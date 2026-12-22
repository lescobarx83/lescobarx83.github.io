import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { TopicGlobeEdge, TopicGlobeNode } from "./TopicGlobeView";

interface TopicGlobeCanvasProps {
  nodes: TopicGlobeNode[];
  edges: TopicGlobeEdge[];
  autoRotate: boolean;
  selectedNodeId: number | null;
  isDark: boolean;
  onSelectNode: (id: number) => void;
  onTopicClick: (id: number) => void;
  onUserInteract: () => void;
  onContextLost: () => void;
}

const SUBJECT_ORDER = ["Math", "Science", "Social Studies", "Spanish"];

function getMasteryColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  return "#ef4444";
}

function computeFibonacciPositions(nodes: TopicGlobeNode[], radius = 2.05): Map<number, [number, number, number]> {
  const map = new Map<number, [number, number, number]>();
  const grouped = [...nodes].sort((a, b) => {
    const ai = SUBJECT_ORDER.indexOf(a.subjectName);
    const bi = SUBJECT_ORDER.indexOf(b.subjectName);
    if (ai !== bi) return ai - bi;
    return a.id - b.id;
  });

  const n = Math.max(1, grouped.length);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  grouped.forEach((node, i) => {
    const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
    const clampedY = Math.max(-0.88, Math.min(0.88, y));
    const r = Math.sqrt(Math.max(0.05, 1 - clampedY * clampedY));
    const theta = goldenAngle * i;
    map.set(node.id, [Math.cos(theta) * r * radius, clampedY * radius, Math.sin(theta) * r * radius]);
  });
  return map;
}

const GlobeScene: React.FC<{
  nodes: TopicGlobeNode[];
  edges: TopicGlobeEdge[];
  autoRotate: boolean;
  selectedNodeId: number | null;
  isDark: boolean;
  onSelectNode: (id: number) => void;
  onTopicClick: (id: number) => void;
}> = ({ nodes, edges, autoRotate, selectedNodeId, isDark, onSelectNode, onTopicClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const positions = useMemo(() => computeFibonacciPositions(nodes, 2.08), [nodes]);

  useFrame((_, delta) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.rotation.y += Math.min(delta, 0.1) * 0.14;
    }
  });

  const wireColor = isDark ? "#60a5fa" : "#0f5449";
  const coreColor = isDark ? "#1e1b4b" : "#cbd5e1";
  const edgeColor = isDark ? "#e2e8f0" : "#334155";

  return (
    <group ref={groupRef}>
      {/* Core & wireframe shells using native Three.js geometry */}
      <mesh>
        <sphereGeometry args={[1.82, 28, 28]} />
        <meshStandardMaterial color={coreColor} transparent opacity={isDark ? 0.62 : 0.42} roughness={0.75} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.96, 32, 32]} />
        <meshBasicMaterial color={wireColor} wireframe transparent opacity={isDark ? 0.18 : 0.22} />
      </mesh>

      {/* Prerequisite edges */}
      {edges.map((edge, idx) => {
        const p1 = positions.get(edge.sourceId);
        const p2 = positions.get(edge.targetId);
        if (!p1 || !p2) return null;
        return (
          <Line
            key={`${edge.sourceId}-${edge.targetId}-${idx}`}
            points={[p1, p2]}
            color={edgeColor}
            lineWidth={1.1}
            transparent
            opacity={isDark ? 0.36 : 0.44}
          />
        );
      })}

      {/* Topic nodes */}
      {nodes.map((node) => {
        const pos = positions.get(node.id);
        if (!pos) return null;
        const isSelected = selectedNodeId === node.id;
        const color = getMasteryColor(node.score);
        const nodeRadius = isSelected ? 0.22 : 0.16;

        return (
          <group key={node.id} position={pos}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node.id);
                onTopicClick(node.id);
              }}
              onPointerOver={() => {
                if (typeof document !== "undefined") document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                if (typeof document !== "undefined") document.body.style.cursor = "auto";
              }}
            >
              <sphereGeometry args={[nodeRadius, 20, 20]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isSelected ? 0.55 : 0.22}
                roughness={0.35}
              />
            </mesh>
            <Html
              distanceFactor={10}
              position={[0, -(nodeRadius + 0.14), 0]}
              center
              style={{ pointerEvents: "none" }}
            >
              <div className={`tg-node-badge ${isDark ? "dark" : "light"}`}>
                {node.name} · {node.score}%
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

const TopicGlobeCanvas: React.FC<TopicGlobeCanvasProps> = ({
  nodes,
  edges,
  autoRotate,
  selectedNodeId,
  isDark,
  onSelectNode,
  onTopicClick,
  onUserInteract,
  onContextLost,
}) => {
  return (
    <div className={`tg-canvas-shell ${isDark ? "is-dark" : "is-light"}`}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 5.6], fov: 50 }}
        gl={{
          antialias: true,
          powerPreference: "low-power",
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (event) => {
            event.preventDefault();
            onContextLost();
          });
        }}
      >
        <ambientLight intensity={isDark ? 0.85 : 1.05} />
        <directionalLight position={[6, 6, 8]} intensity={1.1} />
        <pointLight position={[-6, -4, -6]} intensity={0.45} color={isDark ? "#93c5fd" : "#fef3c7"} />

        <GlobeScene
          nodes={nodes}
          edges={edges}
          autoRotate={autoRotate}
          selectedNodeId={selectedNodeId}
          isDark={isDark}
          onSelectNode={onSelectNode}
          onTopicClick={onTopicClick}
        />

        <OrbitControls
          enableZoom={true}
          enablePan={false}
          minDistance={3.6}
          maxDistance={9.5}
          onStart={onUserInteract}
        />
      </Canvas>
    </div>
  );
};

export default TopicGlobeCanvas;
