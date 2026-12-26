import { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import { RUNE_COMPONENTS, COMPONENT_CATEGORIES } from "../data/components";
import { ComponentCategory } from "../types/rune";
import { Network, Search, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

interface DependencyGraphViewProps {
  onSelectComponent: (id: string) => void;
  onOpenPlayground: (componentId: string, code: string) => void;
}

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: "token" | "category" | "component";
  category?: string;
  platforms?: string[];
  modulePath?: string;
  summary?: string;
  radius?: number;
  color?: string;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  type: "token-rel" | "category-rel" | "component-rel";
}

export function DependencyGraphView({
  onSelectComponent,
  onOpenPlayground,
}: DependencyGraphViewProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    ComponentCategory | "All"
  >("All");
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [, setZoomLevel] = useState(1);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(
    null,
  );
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<
    SVGSVGElement,
    unknown
  > | null>(null);

  // Build nodes and links from tokens, categories, and components
  const { nodes, links } = useMemo(() => {
    const nodeMap = new Map<string, GraphNode>();
    const linkList: GraphLink[] = [];

    // 1. Core Token Nodes
    const tokens = [
      {
        id: "token-palette",
        name: "Kit::palette",
        category: "Tokens",
        summary: "Semantic color tokens (surface, text, accent, border)",
      },
      {
        id: "token-space",
        name: "Kit::space",
        category: "Tokens",
        summary: "Layout spacing & padding scale (xs, sm, md, lg, xl)",
      },
      {
        id: "token-radius",
        name: "Kit::radius",
        category: "Tokens",
        summary: "Corner radius tokens (sm, md, lg, full)",
      },
      {
        id: "token-type",
        name: "Kit::type_scale",
        category: "Tokens",
        summary: "Typography scale & font weights",
      },
      {
        id: "token-motion",
        name: "Kit::motion",
        category: "Tokens",
        summary: "Spring physics & transition curves",
      },
      {
        id: "token-access",
        name: "AccessKit",
        category: "Tokens",
        summary: "Accessibility semantic roles & screen reader announcements",
      },
    ];

    tokens.forEach((t) => {
      nodeMap.set(t.id, {
        id: t.id,
        name: t.name,
        type: "token",
        category: t.category,
        summary: t.summary,
        radius: 28,
        color: "#D9480F",
      });
    });

    // 2. Category Nodes
    COMPONENT_CATEGORIES.forEach((cat) => {
      const catId = `cat-${cat.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
      nodeMap.set(catId, {
        id: catId,
        name: cat,
        type: "category",
        category: cat,
        summary: `Component category group for ${cat}`,
        radius: 24,
        color: "#3B82F6",
      });
      // Link tokens to categories
      linkList.push({
        source: "token-palette",
        target: catId,
        type: "token-rel",
      });
      linkList.push({
        source: "token-space",
        target: catId,
        type: "token-rel",
      });
    });

    // 3. Component Nodes
    RUNE_COMPONENTS.forEach((comp) => {
      const compId = `comp-${comp.id}`;
      const catId = `cat-${comp.category.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;

      nodeMap.set(compId, {
        id: compId,
        name: comp.name,
        type: "component",
        category: comp.category,
        platforms: comp.platforms,
        modulePath: comp.modulePath,
        summary: comp.summary,
        radius: 18,
        color: "#10B981",
      });

      // Link component to category
      linkList.push({ source: catId, target: compId, type: "category-rel" });
      // Link component to tokens
      linkList.push({
        source: "token-palette",
        target: compId,
        type: "token-rel",
      });
      linkList.push({
        source: "token-access",
        target: compId,
        type: "token-rel",
      });

      // Add inter-component relations
      if (comp.id === "tooltip") {
        linkList.push({
          source: "comp-tooltip",
          target: "comp-button",
          type: "component-rel",
        });
        linkList.push({
          source: "comp-tooltip",
          target: "comp-keybind",
          type: "component-rel",
        });
      } else if (comp.id === "field") {
        linkList.push({
          source: "comp-field",
          target: "comp-text-input",
          type: "component-rel",
        });
      } else if (comp.id === "card") {
        linkList.push({
          source: "comp-card",
          target: "comp-button",
          type: "component-rel",
        });
      } else if (comp.id === "dialog") {
        linkList.push({
          source: "comp-dialog",
          target: "comp-button",
          type: "component-rel",
        });
      } else if (comp.id === "toast") {
        linkList.push({
          source: "comp-toast",
          target: "comp-badge",
          type: "component-rel",
        });
      }
    });

    return {
      nodes: Array.from(nodeMap.values()),
      links: linkList,
    };
  }, []);

  // Filtered nodes and links based on search and category
  const filteredData = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const activeNodes = nodes.filter((n) => {
      const matchSearch =
        !q ||
        n.name.toLowerCase().includes(q) ||
        n.summary?.toLowerCase().includes(q) ||
        n.modulePath?.toLowerCase().includes(q);
      const matchCat =
        selectedCategory === "All" ||
        n.category === selectedCategory ||
        n.type === "token";
      return matchSearch && matchCat;
    });

    const activeNodeIds = new Set(activeNodes.map((n) => n.id));
    const activeLinks = links.filter((l) => {
      const srcId =
        typeof l.source === "object" ? (l.source as GraphNode).id : l.source;
      const tgtId =
        typeof l.target === "object" ? (l.target as GraphNode).id : l.target;
      return activeNodeIds.has(srcId) && activeNodeIds.has(tgtId);
    });

    return { nodes: activeNodes, links: activeLinks };
  }, [nodes, links, searchTerm, selectedCategory]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 900;
    const height = containerRef.current.clientHeight || 700;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const g = svg.append("g");

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 4])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
        setZoomLevel(event.transform.k);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    // Simulation
    const simulation = d3
      .forceSimulation<GraphNode>(filteredData.nodes)
      .force(
        "link",
        d3
          .forceLink<GraphNode, GraphLink>(filteredData.links)
          .id((d) => d.id)
          .distance((d) =>
            d.type === "token-rel" ? 120 : d.type === "category-rel" ? 80 : 60,
          ),
      )
      .force("charge", d3.forceManyBody().strength(-220))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force(
        "collision",
        d3.forceCollide().radius((d: any) => (d.radius || 20) + 10),
      );

    simulationRef.current = simulation;

    // Links
    const link = g
      .append("g")
      .selectAll("line")
      .data(filteredData.links)
      .join("line")
      .attr("stroke", (d) =>
        d.type === "token-rel"
          ? "#F97316"
          : d.type === "category-rel"
            ? "#3B82F6"
            : "#10B981",
      )
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", (d) => (d.type === "token-rel" ? 2 : 1.5));

    // Nodes
    const node = g
      .append("g")
      .selectAll("g")
      .data(filteredData.nodes)
      .join("g")
      .call(
        d3
          .drag<any, GraphNode>()
          .on("start", (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on("end", (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }) as any,
      )
      .on("click", (_event, d) => {
        setSelectedNode(d);
      });

    // Node circles
    node
      .append("circle")
      .attr("r", (d) => d.radius || 20)
      .attr("fill", (d) =>
        d.type === "token"
          ? "#D9480F"
          : d.type === "category"
            ? "#2563EB"
            : "#059669",
      )
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 2.5)
      .attr(
        "class",
        "cursor-pointer shadow-md transition-transform hover:scale-110",
      );

    // Node labels
    node
      .append("text")
      .text((d) => d.name)
      .attr("x", 0)
      .attr("y", (d) => (d.radius || 20) + 14)
      .attr("text-anchor", "middle")
      .attr(
        "class",
        "text-[11px] font-medium fill-slate-700 dark:fill-slate-200 pointer-events-none select-none",
      );

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [filteredData]);

  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .call(zoomBehaviorRef.current.scaleBy, 0.7);
    }
  };

  const handleResetZoom = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-[#0B0D10]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#D9480F]/10 dark:bg-[#FB923C]/15 flex items-center justify-center text-[#D9480F] dark:text-[#FB923C]">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Dependency Graph
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive D3 force topology showing shared tokens, categories,
              and component relationships
            </p>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search graph nodes..."
              aria-label="Search graph nodes"
              className="w-52 h-9 pl-8 pr-3 text-xs rounded-lg bg-slate-100 dark:bg-[#171A21] border border-transparent focus:border-[#D9480F] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as any)}
            aria-label="Filter by category"
            className="h-9 px-3 text-xs rounded-lg bg-slate-100 dark:bg-[#171A21] text-slate-900 dark:text-slate-200 border border-transparent focus:border-[#D9480F] outline-none"
          >
            <option value="All">All Categories</option>
            {COMPONENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#171A21] p-1 rounded-lg">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              aria-label="Reset zoom"
              className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
              title="Reset Zoom"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Graph Canvas & Inspector Side Panel */}
      <div className="flex-1 flex relative overflow-hidden" ref={containerRef}>
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 p-3 bg-white/90 dark:bg-[#0F1115]/90 backdrop-blur-md rounded-xl border border-slate-200 dark:border-[#232730] shadow-lg space-y-2 text-xs">
          <div className="font-semibold text-slate-900 dark:text-white">
            Graph Legend
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#D9480F]" />
            <span className="text-slate-600 dark:text-slate-300">
              Shared Tokens (Kit)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#2563EB]" />
            <span className="text-slate-600 dark:text-slate-300">
              Component Categories
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#059669]" />
            <span className="text-slate-600 dark:text-slate-300">
              Rune Components
            </span>
          </div>
        </div>

        {/* Node Inspector Side Panel */}
        {selectedNode && (
          <div className="absolute top-4 right-4 w-80 bg-white dark:bg-[#0F1115] border border-slate-200 dark:border-[#232730] rounded-2xl shadow-2xl p-5 space-y-4 animate-in slide-in-from-right duration-200">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#D9480F] dark:text-[#FB923C]">
                  {selectedNode.type} node
                </span>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {selectedNode.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                aria-label="Close panel"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            {selectedNode.category && (
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">
                  Category:
                </strong>{" "}
                {selectedNode.category}
              </div>
            )}

            {selectedNode.modulePath && (
              <div className="text-xs font-mono bg-slate-100 dark:bg-[#171A21] p-2 rounded text-slate-700 dark:text-slate-300">
                {selectedNode.modulePath}
              </div>
            )}

            {selectedNode.summary && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {selectedNode.summary}
              </p>
            )}

            {selectedNode.platforms && (
              <div className="flex items-center gap-1.5 flex-wrap pt-2">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Platforms:
                </span>
                {selectedNode.platforms.map((p) => (
                  <span
                    key={p}
                    className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-100 dark:bg-[#171A21] text-slate-700 dark:text-slate-300"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}

            {selectedNode.type === "component" && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const cleanId = selectedNode.id.replace("comp-", "");
                    onSelectComponent(cleanId);
                  }}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 transition-colors"
                >
                  View Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cleanId = selectedNode.id.replace("comp-", "");
                    const doc = RUNE_COMPONENTS.find((c) => c.id === cleanId);
                    if (doc) {
                      onOpenPlayground(
                        doc.id,
                        doc.buildSnippet(
                          {},
                          {
                            platform: "desktop",
                            kit: "opencode",
                            theme: "light",
                          },
                        ),
                      );
                    }
                  }}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors"
                >
                  Open in Playground
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
