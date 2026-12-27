import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { buildGraphUsers, sharedProfileAttributes } from "../../lib/profile.js";
import { t } from "../../lib/strings.js";

export default function ThreeForceGraph3D({
  users,
  centerUser = null,
  variant = "embedded",
  onSelect,
}) {
  const mountRef = useRef(null);
  const tooltipRef = useRef(null);
  const graphUsers = useMemo(() => buildGraphUsers(users, centerUser, 72), [centerUser, users]);

  useEffect(() => {
    const el = mountRef.current;
    const tooltip = tooltipRef.current;
    if (!el) return;

    const width = Math.max(el.clientWidth || window.innerWidth, 320);
    const height = Math.max(el.clientHeight || window.innerHeight, 320);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
    camera.position.set(0, 0, 340);

    const renderer = new THREE.WebGLRenderer({
      antialias: window.devicePixelRatio <= 1.5,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(1, 2, 2);
    scene.add(key);

    const graphRoot = new THREE.Group();
    scene.add(graphRoot);

    const nodeData = graphUsers.map((user, index) => {
      const radius = 86 + (index % 5) * 18;
      const angle = index * 2.399963229728653;
      const y = ((index / Math.max(graphUsers.length - 1, 1)) - 0.5) * 170;
      const ring = Math.sqrt(Math.max(radius * radius - y * y * 0.34, 20));
      return {
        user,
        x: Math.cos(angle) * ring,
        y,
        z: Math.sin(angle) * ring,
        vx: 0,
        vy: 0,
        vz: 0,
      };
    });

    const edgeData = [];
    for (let i = 0; i < graphUsers.length; i += 1) {
      for (let j = i + 1; j < graphUsers.length; j += 1) {
        const shared = sharedProfileAttributes(graphUsers[i], graphUsers[j]);
        if (shared.length > 0) {
          edgeData.push({ i, j, weight: shared.length });
        }
      }
    }
    edgeData.sort((a, b) => b.weight - a.weight);
    const visibleEdges = edgeData.slice(0, 220);

    const REPULSION = 1800;
    const ATTRACTION = 0.012;
    const CENTERING = 0.018;
    const DAMPING = 0.74;
    const layoutTicks = Math.min(90, Math.max(32, nodeData.length * 2));

    for (let tick = 0; tick < layoutTicks; tick += 1) {
      const alpha = 1 - tick / layoutTicks;
      for (let i = 0; i < nodeData.length; i += 1) {
        for (let j = i + 1; j < nodeData.length; j += 1) {
          const dx = nodeData[j].x - nodeData[i].x;
          const dy = nodeData[j].y - nodeData[i].y;
          const dz = nodeData[j].z - nodeData[i].z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01;
          const force = (REPULSION * alpha) / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          const fz = (dz / dist) * force;
          nodeData[i].vx -= fx;
          nodeData[i].vy -= fy;
          nodeData[i].vz -= fz;
          nodeData[j].vx += fx;
          nodeData[j].vy += fy;
          nodeData[j].vz += fz;
        }
      }
      for (const edge of visibleEdges) {
        const a = nodeData[edge.i];
        const b = nodeData[edge.j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const strength = ATTRACTION * edge.weight * alpha;
        a.vx += dx * strength;
        a.vy += dy * strength;
        a.vz += dz * strength;
        b.vx -= dx * strength;
        b.vy -= dy * strength;
        b.vz -= dz * strength;
      }
      for (const node of nodeData) {
        node.vx = (node.vx - node.x * CENTERING) * DAMPING;
        node.vy = (node.vy - node.y * CENTERING) * DAMPING;
        node.vz = (node.vz - node.z * CENTERING) * DAMPING;
        node.x += node.vx;
        node.y += node.vy;
        node.z += node.vz;
      }
    }

    const sphereGeo = new THREE.SphereGeometry(5.2, 12, 12);
    const nodeMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      shininess: 30,
    });
    const nodeMesh = new THREE.InstancedMesh(sphereGeo, nodeMat, nodeData.length);
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const attendeeColor = new THREE.Color(0x1d4ed8);
    const centerColor = new THREE.Color(0x18181b);
    const colorFor = (user) => (user.isCenter ? centerColor : attendeeColor);
    const hoverColor = new THREE.Color(0x60a5fa);
    nodeData.forEach((node, index) => {
      const sharedWeight = visibleEdges.reduce((total, edge) => (
        edge.i === index || edge.j === index ? total + edge.weight : total
      ), 0);
      const size = node.user.isCenter ? 1.28 : 0.72 + Math.min(sharedWeight, 12) * 0.045;
      scale.setScalar(size);
      matrix.compose(
        new THREE.Vector3(node.x, node.y, node.z),
        new THREE.Quaternion(),
        scale,
      );
      nodeMesh.setMatrixAt(index, matrix);
      nodeMesh.setColorAt(index, colorFor(node.user));
    });
    nodeMesh.instanceMatrix.needsUpdate = true;
    if (nodeMesh.instanceColor) {
      nodeMesh.instanceColor.needsUpdate = true;
    }
    graphRoot.add(nodeMesh);

    const glowGeo = new THREE.SphereGeometry(9.5, 18, 18);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    });
    const hoverGlow = new THREE.Mesh(glowGeo, glowMat);
    hoverGlow.visible = false;
    graphRoot.add(hoverGlow);

    const edgePositions = new Float32Array(visibleEdges.length * 6);
    visibleEdges.forEach((edge, index) => {
      const a = nodeData[edge.i];
      const b = nodeData[edge.j];
      const offset = index * 6;
      edgePositions.set([a.x, a.y, a.z, b.x, b.y, b.z], offset);
    });
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePositions, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x71717a,
      transparent: true,
      opacity: visibleEdges.length > 150 ? 0.3 : 0.45,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    graphRoot.add(edgeLines);

    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let targetRotationX = -0.18;
    let targetRotationY = 0.34;
    let orbitRadius = 340;
    let hoveredIndex = null;
    const pointer = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();

    function setHoveredNode(nextIndex, event) {
      if (hoveredIndex === nextIndex && !event) {
        return;
      }

      if (hoveredIndex !== null && nodeMesh.instanceColor) {
        const previousNode = nodeData[hoveredIndex];
        nodeMesh.setColorAt(hoveredIndex, colorFor(previousNode.user));
      }

      hoveredIndex = nextIndex;

      if (hoveredIndex === null) {
        hoverGlow.visible = false;
        el.classList.remove("is-node-hovered");
        if (tooltip) {
          tooltip.classList.remove("visible");
        }
      } else {
        const node = nodeData[hoveredIndex];
        nodeMesh.setColorAt(hoveredIndex, hoverColor);
        hoverGlow.position.set(node.x, node.y, node.z);
        hoverGlow.visible = true;
        el.classList.add("is-node-hovered");
        if (tooltip && event) {
          tooltip.textContent = node.user.name || node.user.email || "network.yaml member";
          tooltip.style.left = `${event.clientX}px`;
          tooltip.style.top = `${event.clientY}px`;
          tooltip.classList.add("visible");
        }
      }

      if (nodeMesh.instanceColor) {
        nodeMesh.instanceColor.needsUpdate = true;
      }
    }

    function updatePointer(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function updateHover(event) {
      if (isDragging) {
        return;
      }
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const [hit] = raycaster.intersectObject(nodeMesh, false);
      if (hit?.instanceId !== undefined) {
        setHoveredNode(hit.instanceId, event);
      } else {
        setHoveredNode(null, event);
      }
    }

    const onPointerDown = (e) => { isDragging = true; prevMouse = { x: e.clientX, y: e.clientY }; };
    const onPointerMove = (e) => {
      if (!isDragging) {
        updateHover(e);
        return;
      }
      targetRotationY += (e.clientX - prevMouse.x) * 0.006;
      targetRotationX += (e.clientY - prevMouse.y) * 0.006;
      targetRotationX = Math.max(-1.1, Math.min(1.1, targetRotationX));
      prevMouse = { x: e.clientX, y: e.clientY };
      setHoveredNode(null, e);
    };
    const onPointerLeave = (e) => { setHoveredNode(null, e); };
    const onPointerUp = () => { isDragging = false; };
    const onClick = (event) => {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const [hit] = raycaster.intersectObject(nodeMesh, false);
      if (hit?.instanceId !== undefined && onSelect) {
        onSelect(nodeData[hit.instanceId].user);
      }
    };
    const onWheel = (e) => { orbitRadius = Math.max(160, Math.min(620, orbitRadius + e.deltaY * 0.28)); };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: true });

    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      targetRotationY += isDragging ? 0 : 0.0018;
      graphRoot.rotation.x += (targetRotationX - graphRoot.rotation.x) * 0.08;
      graphRoot.rotation.y += (targetRotationY - graphRoot.rotation.y) * 0.08;
      camera.position.z += (orbitRadius - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    animate();

    const onResize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onClick);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      sphereGeo.dispose();
      nodeMat.dispose();
      glowGeo.dispose();
      glowMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [graphUsers, onSelect]);

  return (
    <div className={`three-graph-wrapper ${variant}`}>
      <div ref={mountRef} className="three-graph-container" />
      <div ref={tooltipRef} className="three-graph-tooltip" />
      {graphUsers.length === 0 && <p className="three-graph-loading">{t("ev_graph_loading")}</p>}
    </div>
  );
}
