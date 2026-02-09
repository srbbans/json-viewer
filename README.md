# JSON to Mindmap | Interactive Visualization

A professional, high-performance web application that converts JSON data into beautiful, interactive mindmap visualizations.

## 🚀 Key Features

- **Horizontal Mindmap Layout**: Clean, hierarchical flow from left to right.
- **Dynamic & Responsive**: Automatically adjusts layout when nodes are expanded or collapsed.
- **Bulletproof Brackets (Composite Spine)**: A robust connector system where each node contributes its own vertical segment, ensuring perfect alignment and zero-overshoot regardless of content size.
- **🔍 Zoom & Pan**: navigate freely with `+`/`-` buttons, `Ctrl + Scroll`, and mouse-drag panning.
- **🍱 Level-Based Colors**: 
  - Level 0 (Root): Lavender
  - Level 1: Soft Blue
  - Level 2: Mint Green
  - Level 3: Peach
  - Level 4+: Soft Pink
- **📱 Fullscreen Mode**: Immersive view toggle for focused exploration.
- **⚡ GPU-Accelerated Animations**: Smooth, 60fps transitions for all UI interactions.

## 🛠️ Architecture: The Composite Spine

The core of the visualization logic is the **Composite Spine** system. Unlike traditional mindmaps that use a single vertical line, this app uses per-node vertical segments:
- **Segments**: Each `mindmap-node` draws its own piece of the connection line.
- **Caps**: The first and last nodes in a group automatically "cap" the spine with 12px curves.
- **Centering**: All horizontal lines connect to the exact vertical center of the node content.

## 📂 Project Structure

- `index.html`: The main structural layout and UI components.
- `index.css`: The "Social UI" design system, animations, and the Composite Spine layout logic.
- `index.js`: The application logic, JSON parsing, tree generation, and zoom/pan functionality.

## 🕹️ Controls

- **Click a Node**: Expand or collapse its children.
- **Drag Background**: Pan the mindmap.
- **Ctrl + Scroll**: Zoom in and out.
- **Header Buttons**: Format JSON, Expand/Collapse All, and Fullscreen toggle.

## 📄 License

Proprietary - All Rights Reserved. See the [LICENSE](file:///d:/00SOURABH/AntiGravityProjects/json-mindmap/LICENSE) file for details.
