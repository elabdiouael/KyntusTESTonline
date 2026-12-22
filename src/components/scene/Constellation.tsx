'use client';

import { Edges } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  IcosahedronGeometry,
  MathUtils,
  MeshPhysicalMaterial,
  OctahedronGeometry,
  TetrahedronGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import { TIERS, type Tier } from '@/config/exam';
import type { TierScore } from '@/lib/scoring';
import type { Stage } from '@/types/exam';
import {
  CELL_HEIGHT,
  COLUMN_HEIGHT,
  EXTENT,
  NODE_COUNT,
  PALE_COLOR,
  PER_TIER,
  RINGS,
  TIER_COUNT,
  TIER_VISUALS,
  columnX,
  placeNode,
} from './formations';

export interface ConstellationProps {
  readonly stage: Stage;
  /** Un booléen par question, dans l'ordre du test. */
  readonly answered: readonly boolean[];
  readonly tierScores: readonly TierScore[] | null;
  readonly highlightedTier: number | null;
  readonly onHighlightTier: (tier: number | null) => void;
  readonly anchorRef: RefObject<HTMLElement | null>;
  /** Étiquettes DOM des colonnes : la scène ne fait que les positionner. */
  readonly labelRefs: RefObject<(HTMLElement | null)[]>;
  readonly reducedMotion: boolean;
}

interface Placement {
  x: number;
  y: number;
  width: number;
  height: number;
}

const FULL_FRAME: Placement = { x: 0.5, y: 0.5, width: 1, height: 1 };
const NODES = Array.from({ length: NODE_COUNT }, (_, index) => index);
/** Décalage entre deux cristaux pendant une recomposition (secondes). */
const STAGGER = 0.032;
const LABEL_Y = -COLUMN_HEIGHT / 2 - CELL_HEIGHT * 0.52;

function createSolid(solid: Tier['solid']): BufferGeometry {
  switch (solid) {
    case 'tetrahedron':
      return new TetrahedronGeometry(1.18);
    case 'cube':
      return new BoxGeometry(1.28, 1.28, 1.28);
    case 'octahedron':
      return new OctahedronGeometry(1.14);
    case 'dodecahedron':
      return new DodecahedronGeometry(1.02);
    case 'icosahedron':
      return new IcosahedronGeometry(1.04);
  }
}

/** Tache d'ombre bleutée, dessinée une fois : bien moins coûteuse qu'une ombre recalculée. */
function createShadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(0, 98, 255, 0.26)');
    gradient.addColorStop(0.45, 'rgba(0, 98, 255, 0.09)');
    gradient.addColorStop(1, 'rgba(0, 98, 255, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

export function Constellation({
  stage,
  answered,
  tierScores,
  highlightedTier,
  onHighlightTier,
  anchorRef,
  labelRefs,
  reducedMotion,
}: ConstellationProps) {
  const canvas = useThree((state) => state.gl.domElement);

  const frameRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const coreRef = useRef<Group>(null);
  const heartRef = useRef<Mesh>(null);
  const ringsRef = useRef<Group>(null);
  const tubesRef = useRef<Group>(null);
  const shadowRef = useRef<Mesh>(null);
  const nodeRefs = useRef<(Mesh | null)[]>([]);
  const columnLift = useRef<number[]>(Array.from({ length: TIER_COUNT }, () => 0));

  const placement = useRef<Placement>({ ...FULL_FRAME });
  const tick = useRef(0);
  const clock = useRef(0);
  const stageStart = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const drag = useRef({ active: false, lastX: 0, yaw: 0 });

  const geometries = useMemo(() => TIER_VISUALS.map(({ solid }) => createSolid(solid)), []);
  const materials = useMemo(
    () =>
      NODES.map((index) => {
        const visual = TIER_VISUALS[Math.floor(index / PER_TIER)]!;
        return new MeshPhysicalMaterial({
          color: visual.color,
          roughness: 0.24,
          metalness: 0,
          // Reflets teintés : un reflet blanc sur du cobalt vire au violet.
          specularColor: new Color('#7cc4ff'),
          clearcoat: 0.35,
          clearcoatRoughness: 0.12,
          flatShading: true,
          envMapIntensity: 0.6,
        });
      }),
    [],
  );
  const shadowTexture = useMemo(createShadowTexture, []);

  /** Couleur visée par chaque cristal selon l'écran, et ordre d'empilement dans les colonnes. */
  const targets = useMemo(() => {
    const pale = new Color(PALE_COLOR);
    return NODES.map((index) => {
      const tier = Math.floor(index / PER_TIER);
      const slot = index % PER_TIER;
      const visual = TIER_VISUALS[tier]!;
      const own = new Color(visual.color);

      if (stage === 'results' && tierScores) {
        // Les bonnes réponses remplissent la colonne depuis le bas : sa hauteur est le score.
        const outcomes = tierScores[tier]!.outcomes;
        const isCorrect = outcomes[slot] === 'correct';
        const correctBefore = outcomes.slice(0, slot).filter((o) => o === 'correct').length;
        const correctTotal = tierScores[tier]!.correct;
        return {
          color: isCorrect ? own : pale,
          scale: visual.size * (isCorrect ? 1.42 : 0.7),
          slot: isCorrect ? correctBefore : correctTotal + (slot - correctBefore),
        };
      }
      if (stage === 'exam') {
        const done = answered[index] === true;
        return { color: done ? own : pale, scale: visual.size * (done ? 1.15 : 0.95), slot };
      }
      return { color: own, scale: visual.size, slot };
    });
  }, [answered, stage, tierScores]);

  useEffect(
    () => () => {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      shadowTexture.dispose();
    },
    [geometries, materials, shadowTexture],
  );

  useEffect(() => {
    stageStart.current = clock.current;
    drag.current.active = false;
    drag.current.yaw = 0;
  }, [stage]);

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
      if (drag.current.active) {
        drag.current.yaw = MathUtils.clamp(
          drag.current.yaw + (event.clientX - drag.current.lastX) * 0.008,
          -1.1,
          1.1,
        );
        drag.current.lastX = event.clientX;
      }
    };
    const onDown = (event: PointerEvent) => {
      drag.current.active = true;
      drag.current.lastX = event.clientX;
    };
    const onUp = () => {
      drag.current.active = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [canvas, reducedMotion]);

  const target = useMemo(() => new Vector3(), []);

  useFrame((state, rawDelta) => {
    // Un onglet revenu au premier plan peut livrer un delta énorme : on le borne.
    const delta = Math.min(rawDelta, 1 / 20);
    clock.current += delta;
    const time = reducedMotion ? 4 : clock.current;
    const sinceStage = clock.current - stageStart.current;
    const { viewport } = state;

    /* 1. Cadrage : la composition suit la zone réservée par la mise en page. */
    if (tick.current % 6 === 0) {
      const anchor = stage === 'exam' ? null : anchorRef.current;
      const canvasBox = canvas.getBoundingClientRect();
      if (anchor && canvasBox.width > 0 && canvasBox.height > 0) {
        const box = anchor.getBoundingClientRect();
        placement.current.x = (box.left + box.width / 2 - canvasBox.left) / canvasBox.width;
        placement.current.y = (box.top + box.height / 2 - canvasBox.top) / canvasBox.height;
        placement.current.width = box.width / canvasBox.width;
        placement.current.height = box.height / canvasBox.height;
      } else if (stage === 'exam') {
        Object.assign(placement.current, FULL_FRAME);
      }
    }
    tick.current += 1;

    const frame = frameRef.current;
    const spin = spinRef.current;
    if (!frame || !spin) return;

    const place = placement.current;
    const extent = EXTENT[stage];
    const fit =
      stage === 'exam'
        ? viewport.height / extent.height
        : Math.min(
            (place.width * viewport.width) / extent.width,
            (place.height * viewport.height) / extent.height,
          );
    const isFirstFrame = tick.current === 1;
    const follow = isFirstFrame ? 1000 : 4.2;
    frame.position.x = MathUtils.damp(frame.position.x, (place.x - 0.5) * viewport.width, follow, delta);
    frame.position.y = MathUtils.damp(frame.position.y, (0.5 - place.y) * viewport.height, follow, delta);
    frame.scale.setScalar(MathUtils.damp(frame.scale.x, fit, follow, delta));

    /* 2. Parallaxe du curseur, et rotation à la main sur les résultats. */
    if (!drag.current.active) drag.current.yaw = MathUtils.damp(drag.current.yaw, 0, 1.6, delta);
    const reach = stage === 'exam' ? 0.04 : stage === 'results' ? 0.2 : 0.3;
    const yaw = pointer.current.x * reach + (stage === 'results' ? drag.current.yaw - 0.1 : 0);
    const pitch = pointer.current.y * reach * 0.6 + (stage === 'results' ? 0.1 : 0);
    spin.rotation.y = MathUtils.damp(spin.rotation.y, yaw, 4, delta);
    spin.rotation.x = MathUtils.damp(spin.rotation.x, pitch, 4, delta);

    /* 3. Les 25 cristaux. */
    const aspect = viewport.width / viewport.height;
    for (let index = 0; index < NODE_COUNT; index += 1) {
      const mesh = nodeRefs.current[index];
      const goal = targets[index]!;
      if (!mesh) continue;
      const tier = Math.floor(index / PER_TIER);
      const started = sinceStage > goal.slot * STAGGER * TIER_COUNT + tier * STAGGER;
      const speed = reducedMotion ? 1000 : started ? 5.2 : 0.4;

      placeNode(target, stage, tier, goal.slot, time, aspect);
      if (stage === 'results') target.y += columnLift.current[tier]!;
      mesh.position.x = MathUtils.damp(mesh.position.x, target.x, speed, delta);
      mesh.position.y = MathUtils.damp(mesh.position.y, target.y, speed, delta);
      mesh.position.z = MathUtils.damp(mesh.position.z, target.z, speed, delta);
      mesh.scale.setScalar(MathUtils.damp(mesh.scale.x, goal.scale, speed, delta));

      const spinSpeed = stage === 'exam' ? 0.08 : 0.34;
      mesh.rotation.x = time * spinSpeed + index;
      mesh.rotation.y = time * spinSpeed * 1.3 + index * 0.7;
      materials[index]!.color.lerp(goal.color, 1 - Math.exp(-4 * delta));
    }

    /* 4. Noyau réfractif et anneaux : présents au briefing seulement. */
    const showOrbit = stage === 'briefing' ? 1 : 0;
    const core = coreRef.current;
    if (core) {
      core.scale.setScalar(MathUtils.damp(core.scale.x, showOrbit, 4.5, delta));
      // Invisible, il ne déclenche plus la passe de transmission : le test ne la paie pas.
      core.visible = core.scale.x > 0.02;
      core.rotation.y = time * 0.16;
      core.rotation.x = Math.sin(time * 0.21) * 0.25;
      core.position.y = Math.sin(time * 0.7) * 0.06;
    }
    if (heartRef.current) {
      heartRef.current.rotation.y = -time * 0.5;
      heartRef.current.rotation.z = time * 0.3;
    }
    const rings = ringsRef.current;
    if (rings) {
      rings.scale.setScalar(MathUtils.damp(rings.scale.x, showOrbit, 4.5, delta));
      rings.visible = rings.scale.x > 0.02;
    }

    /* 5. Tubes de verre des résultats. */
    const tubes = tubesRef.current;
    if (tubes) {
      const shown = stage === 'results' ? 1 : 0;
      tubes.scale.y = MathUtils.damp(tubes.scale.y, shown, 5, delta);
      tubes.visible = tubes.scale.y > 0.02;
      tubes.children.forEach((column, tier) => {
        const lifted = MathUtils.damp(
          columnLift.current[tier]!,
          highlightedTier === tier ? 0.24 : 0,
          9,
          delta,
        );
        columnLift.current[tier] = lifted;
        column.position.y = lifted;
      });
    }

    /* 6. Étiquettes : le pied de chaque colonne est projeté en pixels. */
    if (stage === 'results') {
      spin.updateWorldMatrix(true, false);
      labelRefs.current.forEach((label, tier) => {
        if (!label) return;
        target.set(columnX(tier), LABEL_Y + columnLift.current[tier]!, 0);
        spin.localToWorld(target).project(state.camera);
        const x = (target.x * 0.5 + 0.5) * state.size.width;
        const y = (0.5 - target.y * 0.5) * state.size.height;
        label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      });
    }

    const shadow = shadowRef.current;
    if (shadow) {
      const material = shadow.material as MeshBasicMaterial;
      material.opacity = MathUtils.damp(material.opacity, stage === 'exam' ? 0 : 1, 4, delta);
      shadow.position.y = MathUtils.damp(shadow.position.y, stage === 'results' ? -2.78 : -3.45, 4, delta);
    }
  });

  const hoverProps = (tier: number) =>
    stage === 'results'
      ? {
          onPointerOver: (event: ThreeEvent<PointerEvent>) => {
            event.stopPropagation();
            onHighlightTier(tier);
          },
          onPointerOut: () => onHighlightTier(null),
        }
      : {};

  return (
    <group ref={frameRef}>
      <mesh ref={shadowRef} position={[0, -3.45, 0]} rotation={[-Math.PI / 2 + 0.14, 0, 0]}>
        <planeGeometry args={[7, 4.2]} />
        <meshBasicMaterial map={shadowTexture} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      <group ref={spinRef}>
        <group ref={coreRef} scale={0}>
          <mesh ref={heartRef}>
            <icosahedronGeometry args={[0.62, 0]} />
            <meshPhysicalMaterial
              color="#0052ff"
              emissive="#0052ff"
              emissiveIntensity={0.4}
              roughness={0.2}
              specularColor="#7cc4ff"
              clearcoat={0.4}
              flatShading
            />
          </mesh>
          <mesh>
            <icosahedronGeometry args={[1.5, 0]} />
            <meshPhysicalMaterial
              transmission={1}
              thickness={1.1}
              ior={1.3}
              dispersion={2}
              roughness={0}
              color="#ffffff"
              attenuationColor="#8fb2ff"
              attenuationDistance={4.5}
              clearcoat={1}
              clearcoatRoughness={0.04}
              specularColor="#9fd2ff"
              envMapIntensity={0.3}
              flatShading
            />
            <Edges threshold={10} color="#2f86ff" transparent opacity={0.7} />
          </mesh>
          {/* Voile à facettes : sur fond blanc, il redonne du relief au verre. */}
          <mesh scale={1.003}>
            <icosahedronGeometry args={[1.5, 0]} />
            <meshLambertMaterial
              color="#1a58ff"
              transparent
              opacity={0.26}
              depthWrite={false}
              flatShading
            />
          </mesh>
        </group>

        <group ref={ringsRef} scale={0}>
          {RINGS.map((ring, index) => (
            <mesh key={ring.radius} quaternion={ring.quaternion}>
              <torusGeometry args={[ring.radius, 0.0075, 6, 160]} />
              <meshBasicMaterial
                color={TIER_VISUALS[index]!.color}
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>

        {NODES.map((index) => {
          const tier = Math.floor(index / PER_TIER);
          return (
            <mesh
              key={index}
              ref={(mesh) => {
                nodeRefs.current[index] = mesh;
              }}
              scale={0}
              geometry={geometries[tier]}
              material={materials[index]}
            />
          );
        })}

        <group ref={tubesRef} scale={[1, 0, 1]} visible={false}>
          {TIERS.map((tier, index) => (
            <group key={tier.difficulty} position={[columnX(index), 0, 0]}>
              <mesh {...hoverProps(index)}>
                <cylinderGeometry args={[0.55, 0.55, COLUMN_HEIGHT, 48, 1, true]} />
                <meshPhysicalMaterial
                  color="#8fb0ff"
                  transparent
                  opacity={highlightedTier === index ? 0.34 : 0.2}
                  roughness={0.04}
                  clearcoat={0.6}
                  side={DoubleSide}
                  depthWrite={false}
                  envMapIntensity={0.5}
                />
              </mesh>
              {[-1, 1].map((end) => (
                <mesh
                  key={end}
                  position={[0, (COLUMN_HEIGHT / 2) * end, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <torusGeometry args={[0.55, end === -1 ? 0.03 : 0.018, 12, 64]} />
                  <meshStandardMaterial color={TIER_VISUALS[index]!.color} roughness={0.25} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
