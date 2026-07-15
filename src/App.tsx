// App.tsx — Top-level orchestrator; mirrors Shape3D.cpp + GLCanvas state logic

import { useState, useCallback, useRef, type ChangeEvent } from "react";
import { Toolbar } from "./components/Toolbar";
import { Canvas2D } from "./components/Canvas2D";
import { Canvas3D } from "./components/Canvas3D";
import { StatusBar } from "./components/StatusBar";
import { Shape } from "./shapes/Shape";
import { Rectangle } from "./shapes/Rectangle";
import { Square } from "./shapes/Square";
import { Circle } from "./shapes/Circle";
import { STL } from "./utils/STL";
import { DataClass } from "./utils/DataClass";
import { PROJECT_EXTENSION, serializeProject, deserializeProject } from "./utils/ProjectFile";

type ShapeType = "rect" | "square" | "circle" | "none";
type Mode = "none" | "draw" | "edit";

// factory — mirrors the switch in GLCanvas::mousePressEvent
function createShape(type: string, s: { x: number; y: number }, e: { x: number; y: number }): Shape | null {
  if (type === "rect") return new Rectangle(s, e);
  if (type === "square") return new Square(s, e);
  if (type === "circle") return new Circle(s, e);
  return null;
}

export default function App() {
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [shape, setShape] = useState<Shape | null>(null);
  const [shapeType, setShapeType] = useState<ShapeType>("none");
  const [mode, setMode] = useState<Mode>("none");
  const [show3D, setShow3D] = useState(false);
  const [meshData, setMeshData] = useState<number[]>([]);
  const [tick, setTick] = useState(0); // force 2D re-render
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dataClass = useRef(new DataClass());

  console.log(tick);

  const handleShapeCreated = useCallback((s: Shape) => {
    setShapes((prev) => [...prev, s]);
    setShape(s);
    setMode("draw");
    setShow3D(false);
    setMeshData([]);
  }, []);

  const handleShapeUpdated = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  const handleShapeSelect = (t: ShapeType) => {
    setShapeType(t);
    setMode("draw");
    setShow3D(false);
    setMeshData([]);
  };

  const handleModeChange = (m: Mode) => {
    setMode(m);
    setShow3D(false);
  };

  const handleToggle3D = () => {
    const activeShape = shape ?? shapes[0] ?? null;
    if (!activeShape && meshData.length === 0) return;

    const next = !show3D;
    setShow3D(next);
    if (next && activeShape) {
      const mesh = activeShape.getMesh3D();
      dataClass.current.storeData(mesh);
      setMeshData(mesh);
    } else {
      setMeshData([]);
    }
  };

  const handleClear = () => {
    setShapes([]);
    setShape(null);
    setShapeType("none");
    setMode("none");
    setShow3D(false);
    setMeshData([]);
  };

  const handleSaveSTL = () => {
    const data = meshData.length > 0 ? meshData : shape?.getMesh3D() ?? [];
    if (data.length) STL.saveSTL(data);
  };

  const handleLoadSTL = async () => {
    const data = await STL.loadSTL();
    if (data.length === 0) return;
    setShapes([]);
    setShape(null);
    dataClass.current.storeData(data);
    setMeshData(data);
    setShow3D(true);
    setMode("none");
  };

  const handleSaveProject = () => {
    if (shapes.length === 0) {
      window.alert("Draw at least one shape before saving a project.");
      return;
    }

    const content = serializeProject(shapes);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `drawing.${PROJECT_EXTENSION}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleOpenProject = () => {
    fileInputRef.current?.click();
  };

  const handleProjectFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const content = await file.text();
    const loadedShapes = deserializeProject(content);

    if (loadedShapes.length === 0) {
      window.alert("This file does not contain any supported shapes.");
      event.target.value = "";
      return;
    }

    setShapes(loadedShapes);
    setShape(loadedShapes[loadedShapes.length - 1]);
    setShapeType("none");
    setMode("none");
    setShow3D(false);
    setMeshData([]);
    event.target.value = "";
  };

  const hasShape = shapes.length > 0 || !!shape || meshData.length > 0;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={`.${PROJECT_EXTENSION}`}
        onChange={handleProjectFileSelected}
        className="hidden"
      />

      <div className="flex flex-col h-screen w-screen bg-zinc-950 overflow-hidden">
        <Toolbar
          activeShape={shapeType}
          mode={mode}
          show3D={show3D}
          hasShape={hasShape}
          onShapeSelect={handleShapeSelect}
          onModeChange={handleModeChange}
          onToggle3D={handleToggle3D}
          onClear={handleClear}
          onSaveSTL={handleSaveSTL}
          onLoadSTL={handleLoadSTL}
          onSaveProject={handleSaveProject}
          onOpenProject={handleOpenProject}
        />

        {/* Canvas area */}
        <main className="flex-1 relative overflow-hidden">
          {/* 2D canvas — always mounted, hidden when 3D */}
          <div className={`absolute inset-0 transition-opacity duration-200 ${show3D ? "opacity-0 pointer-events-none" : "opacity-100"}`}>
            <Canvas2D
              shape={shape}
              shapes={shapes}
              mode={mode}
              shapeType={shapeType}
              onShapeCreated={handleShapeCreated}
              onShapeUpdated={handleShapeUpdated}
              createShape={createShape}
            />
            {/* Empty state hint */}
            {!shape && !show3D && shapes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-zinc-600 font-mono text-sm select-none">
                  Select a shape from the toolbar and draw on the canvas
                </p>
              </div>
            )}
          </div>

          {/* 3D canvas — only mounted when needed */}
          {show3D && (
            <div className="absolute inset-0">
              <Canvas3D meshData={meshData} />
            </div>
          )}
        </main>

        <StatusBar
          shapeName={shape?.name() ?? (meshData.length > 0 ? "STL Model" : shapes.length > 0 ? `${shapes.length} shapes` : null)}
          mode={mode}
          show3D={show3D}
          vertCount={meshData.length}
          shapeCount={shapes.length}
        />
      </div>
    </>
  );
}
