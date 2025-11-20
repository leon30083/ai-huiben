# **AI Coding 开发指令书：互动绘本编辑器 (Web版) \- V3.2 (适配带表头 CSV)**

## **0\. 全局角色与上下文设置 (Context)**

项目目标：  
开发一款“互动绘本编辑器”。  
关键变动 (V3.0)： 用户已将所有素材放入项目的 public 文件夹。我们需要实现\*\*“约定优于配置” (Convention over Configuration)\*\* 的自动加载策略。  
**本地资源结构 (Public Folder):**

* audio.mp3: 主音频文件。  
* 1.jpg \~ 11.jpg: 对应第 1 句到第 11 句的插图。  
* Elephant Shrew象鼩.csv: 包含文稿数据的 CSV 文件。

核心数据结构 (JSON Schema):  
(保持 V2.0 的结构不变，含双语支持)  
interface SyncNode {  
  id: string;  
  startTime: number;  
  endTime: number;  
  content: { en: string; zh: string };  
  visualState: {  
    imageUrl: string; // 如果为空，前端应尝试自动加载 \`/${index \+ 1}.jpg\`  
    camera: { start: any; end: any };  
    interactiveHotspots: any\[\];  
  };  
}

## **Step 1: 搭建脚手架与应用布局 (Prompt 1\)**

**指令内容：**

请作为一名 React 专家，帮我初始化这个项目。

1. 使用 Vite \+ React \+ TypeScript \+ Tailwind CSS 创建项目结构。  
2. 安装 lucide-react, clsx, tailwind-merge, papaparse (用于解析 CSV)。  
3. 设计 **“双窗格协同编辑”** 布局：  
   * **Header:** 标题 "Elephant Shrew Editor"，包含 "Load Demo Data" (加载演示数据) 按钮。  
   * **Left Panel:** 音频波形 \+ 脚本列表。  
   * **Right Panel:** 可视化舞台。  
4. **状态初始化 (Zustand):**  
   * timeline 初始为空数组 \[\]。  
   * audioUrl 初始设为 "/audio.mp3" (直接指向 public 文件夹)。  
5. 输出完成的代码，确保界面美观，使用深色模式。

## **Step 2: 集成音频波形编辑器 (Prompt 2\)**

**指令内容：**

实现左侧核心功能：**音频波形编辑器**。

1. 安装 wavesurfer.js。  
2. 创建 AudioWaveform 组件。  
3. **自动加载逻辑：**  
   * 组件挂载时，直接加载 store 中的 audioUrl (即 /audio.mp3)。  
   * 不要等待用户上传，直接显示波形。  
4. **功能要求：**  
   * 启用 RegionsPlugin。  
   * 监听 timeline 数据变化，自动在波形上渲染 Regions。  
   * 实现拖拽调整时间、点击跳转播放的交互。  
   * Region 颜色：使用半透明的 rgba(255, 255, 255, 0.2)，选中时加深。

## **Step 3: 脚本列表与 CSV 自动解析 (Prompt 3\) \[已更新\]**

**指令内容：**

实现 **脚本列表** 和 **CSV 自动加载** 功能。

1. **实现 "Load Demo Data" 按钮逻辑:**  
   * 当用户点击 Header 上的该按钮时，使用 fetch("/Elephant Shrew象鼩.csv") 获取文件内容。  
   * 使用 PapaParse 解析 CSV。  
   * **关键解析配置 (Updated):** 设置 header: true (启用表头模式) 和 skipEmptyLines: true。  
   * **字段映射规则 (基于新的 CSV 格式):**  
     * 读取 row\["序号"\] \-\> 作为 ID。  
     * 读取 row\["英文"\] \-\> 映射到 content.en。  
     * 读取 row\["中文"\] \-\> 映射到 content.zh。  
   * **生成 Timeline:** 遍历解析后的数据，生成 SyncNode 对象。  
     * startTime / endTime: 默认按顺序每句分配 5 秒 (0-5s, 5-10s...)。  
   * 更新到 store 中。  
2. **脚本列表渲染:**  
   * 显示双语列表 (英文主，中文辅)。  
   * **图片缩略图 (Auto-match):** 在每行脚本右侧，渲染一个 \<img /\>。  
     * src 属性逻辑：自动尝试加载 /public/${index \+ 1}.jpg (例如序号为 "1" 的行，加载 "1.jpg")。  
3. **高亮逻辑:** 随音频播放高亮当前行。

## **Step 4: 图片舞台与自动绑定 (Prompt 4\)**

**指令内容：**

实现右侧 **视觉舞台 (Visual Stage)**。

1. 安装 react-konva konva use-image。  
2. 创建 VisualStage 组件。  
3. **智能图片加载 (Smart Image Loading):**  
   * 获取当前播放时间对应的 Active Node。  
   * 决定显示的图片 URL：  
     * **优先:** 检查 node.visualState.imageUrl 是否有值。  
     * **后备 (Fallback):** 如果为空，根据当前 Node 在数组中的索引 (index)，自动构造路径 /${index \+ 1}.jpg。  
   * 这样，只要 CSV 加载了，对应的 1.jpg \- 11.jpg 就会自动出现在舞台上，无需手动上传。  
4. **Ken Burns 编辑器:**  
   * 实现 Start View (绿框) / End View (红框) 的拖拽编辑。  
   * 实时保存坐标数据。

## **Step 5: 预览与导出 (Prompt 5\)**

**指令内容：**

完成最终闭环。

1. **预览模式:**  
   * 隐藏编辑框，只显示图片和字幕。  
   * 图片应用 Ken Burns 动画 (使用 Konva Tween 或 CSS animation)。  
   * 字幕条：设计一个半透明黑色背景的字幕条，显示当前的双语文本。  
2. **导出 JSON:**  
   * 导出完整数据结构，供后续开发播放器使用。  
3. **调试检查:**  
   * 确保点击 "Load Demo Data" 后，音频、文本列表、舞台图片能瞬间全部就位，无需任何额外操作。