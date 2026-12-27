import * as d3 from "d3";
import { useMemo, useRef, useState } from "react";
import { initials } from "../../lib/format.js";
import { buildGraphUsers, sharedProfileAttributes, yamlKeyForAttribute } from "../../lib/profile.js";

export default function ForceGraph2D({ users, centerUser = null, onSelect }) {
  const containerRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [tooltip, setTooltip] = useState({ x: 0, y: 0 });

  const graphUsers = useMemo(() => buildGraphUsers(users, centerUser, 64), [centerUser, users]);

  const layout = useMemo(() => {
    if (!graphUsers.length) {
      return { nodes: [], links: [] };
    }

    const width = 1080;
    const height = 640;
    const centerId = centerUser ? graphUsers[0]?.id : null;
    const nodes = graphUsers.map((user, index) => ({
      id: user.id,
      user,
      isCenter: user.isCenter,
      radius: user.isCenter ? 38 : 27,
      x: width / 2 + Math.cos(index * 2.399963229728653) * 160,
      y: height / 2 + Math.sin(index * 2.399963229728653) * 120,
    }));

    const links = [];
    if (centerId) {
      for (let i = 1; i < graphUsers.length; i += 1) {
        const shared = sharedProfileAttributes(graphUsers[0], graphUsers[i]);
        links.push({
          source: centerId,
          target: graphUsers[i].id,
          weight: Math.max(shared.length, 1),
          shared,
        });
      }
    }

    for (let i = centerId ? 1 : 0; i < graphUsers.length; i += 1) {
      for (let j = i + 1; j < graphUsers.length; j += 1) {
        const shared = sharedProfileAttributes(graphUsers[i], graphUsers[j]);
        if (shared.length > 0) {
          links.push({
            source: graphUsers[i].id,
            target: graphUsers[j].id,
            weight: shared.length,
            shared,
          });
        }
      }
    }

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const visibleLinks = links
      .sort((a, b) => b.weight - a.weight)
      .slice(0, centerId ? 180 : 120);

    if (centerId && nodeById.has(centerId)) {
      const node = nodeById.get(centerId);
      node.fx = width / 2;
      node.fy = height / 2;
    }

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(visibleLinks)
        .id((node) => node.id)
        .distance((link) => Math.max(88, 245 - link.weight * 32))
        .strength((link) => Math.min(0.72, 0.22 + link.weight * 0.11)))
      .force("charge", d3.forceManyBody().strength((node) => (node.isCenter ? -920 : -430)))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide((node) => node.radius + 16).iterations(3))
      .stop();

    simulation.tick(220);
    simulation.stop();

    return {
      nodes: nodes.map((node) => ({
        ...node,
        x: Math.max(58, Math.min(width - 58, node.x)),
        y: Math.max(58, Math.min(height - 58, node.y)),
      })),
      links: visibleLinks.map((link) => ({
        ...link,
        sourceId: typeof link.source === "object" ? link.source.id : link.source,
        targetId: typeof link.target === "object" ? link.target.id : link.target,
      })),
    };
  }, [centerUser, graphUsers]);

  const nodeById = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout.nodes]);

  function updateTooltip(event) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  return (
    <div className="force-graph" ref={containerRef}>
      <svg className="force-graph-svg" viewBox="0 0 1080 640" role="img" aria-label="Shared-values network graph">
        <g className="force-links">
          {layout.links.map((link, index) => {
            const source = nodeById.get(link.sourceId);
            const target = nodeById.get(link.targetId);
            if (!source || !target) return null;
            return (
              <line
                key={`${link.sourceId}-${link.targetId}-${index}`}
                className="force-link"
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                style={{
                  strokeWidth: Math.min(4, 1.1 + link.weight * 0.55),
                  opacity: Math.min(0.62, 0.2 + link.weight * 0.08),
                }}
              >
                <title>{link.shared?.length ? `Shared: ${link.shared.map(yamlKeyForAttribute).join(", ")}` : "Connected"}</title>
              </line>
            );
          })}
        </g>
        <g className="force-nodes">
          {layout.nodes.map((node) => (
            <g
              key={node.id}
              className={`force-node ${node.isCenter ? "is-center" : ""} ${hoveredNode?.id === node.id ? "is-hovered" : ""}`}
              role="button"
              tabIndex={0}
              transform={`translate(${node.x} ${node.y})`}
              onClick={() => onSelect?.(node.user)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect?.(node.user);
                }
              }}
              onMouseEnter={(event) => {
                setHoveredNode(node);
                updateTooltip(event);
              }}
              onMouseMove={updateTooltip}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle className="force-node-halo" r={node.radius + 12} />
              <circle className="force-node-shell" r={node.radius} />
              <text className="force-node-label" textAnchor="middle" dominantBaseline="central">
                {initials(node.user.name ?? node.user.email ?? "LB")}
              </text>
            </g>
          ))}
        </g>
      </svg>
      {hoveredNode && (
        <div className="force-graph-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <strong>{hoveredNode.user.name}</strong>
          <span>{[hoveredNode.user.role, hoveredNode.user.company].filter(Boolean).join(" · ")}</span>
        </div>
      )}
      {!layout.nodes.length && <p className="force-graph-loading">No nodes yet.</p>}
    </div>
  );
}
