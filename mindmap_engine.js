/**
   * ============================================================================
   * MIND MAP STUDIO - CORE INTERACTIVE ENGINE (mindmap-engine.js.html)
   * ============================================================================
   * 
   * Động cơ Mind Map chuyên nghiệp được xây dựng bằng SVG và Interactive Canvas:
   * - Hỗ trợ cả 2 bố cục chuẩn mực: Radial Layout (tỏa 2 phía) và Tree Layout (trái sang phải).
   * - Chuyển đổi layout tức thì không mất dữ liệu, không đổi cấu trúc logic.
   * - Hệ thống đường nối Bezier mượt mà, tự động cân đối và khử chồng lấn.
   * - Kéo thả tái cấu trúc (Drag & Drop Reparenting), in-place editing, phím tắt.
   * - Hệ thống Undo/Redo đa tầng (State Snapshot Stack).
   * - Tương thích màn hình cảm ứng: Pan, Pinch-to-zoom, Touch selection.
   */

  (function (window) {
    'use strict';

    // Bảng màu chuẩn mực phong phú cho các nhánh chính (Harmonious Theme Palette - 24 Themes kèm dải màu viền Gradient thời thượng)
    const BRANCH_THEMES = [
      { bg: '#EFF6FF', text: '#1E40AF', border: '#3B82F6', line: '#3B82F6', grad: ['#2563EB', '#06B6D4'] }, // 1. Sapphire Blue (Lam ngọc -> Cyan)
      { bg: '#ECFDF5', text: '#065F46', border: '#10B981', line: '#10B981', grad: ['#10B981', '#84CC16'] }, // 2. Emerald Green (Lục bảo -> Chanh)
      { bg: '#FFFBEB', text: '#92400E', border: '#F59E0B', line: '#F59E0B', grad: ['#F59E0B', '#EF4444'] }, // 3. Amber Gold (Hổ phách -> Cam đỏ)
      { bg: '#FDF2F8', text: '#9D174D', border: '#EC4899', line: '#EC4899', grad: ['#EC4899', '#F43F5E'] }, // 4. Rose Ruby (Hồng Ruby -> Đỏ hồng)
      { bg: '#F5F3FF', text: '#5B21B6', border: '#8B5CF6', line: '#8B5CF6', grad: ['#8B5CF6', '#EC4899'] }, // 5. Amethyst Violet (Tím Thạch Anh -> Hồng)
      { bg: '#F0FDFA', text: '#115E59', border: '#14B8A6', line: '#14B8A6', grad: ['#14B8A6', '#06B6D4'] }, // 6. Teal Mint (Xanh mòng két -> Lam ngọc)
      { bg: '#FFF7ED', text: '#9A3412', border: '#F97316', line: '#F97316', grad: ['#F97316', '#EF4444'] }, // 7. Sunset Orange (Cam hoàng hôn -> Đỏ san hô)
      { bg: '#F0F9FF', text: '#0369A1', border: '#0284C7', line: '#0284C7', grad: ['#0284C7', '#3B82F6'] }, // 8. Sky Cyan (Xanh da trời -> Sapphire)
      { bg: '#F7FEE7', text: '#3F6212', border: '#84CC16', line: '#84CC16', grad: ['#84CC16', '#10B981'] }, // 9. Lime Green (Xanh chanh -> Lục bảo)
      { bg: '#FDF4FF', text: '#86198F', border: '#D946EF', line: '#D946EF', grad: ['#D946EF', '#8B5CF6'] }, // 10. Fuchsia Pink (Hồng sen -> Tím)
      { bg: '#FEF2F2', text: '#991B1B', border: '#EF4444', line: '#EF4444', grad: ['#EF4444', '#F97316'] }, // 11. Coral Red (Đỏ san hô -> Cam)
      { bg: '#ECFEFF', text: '#155E75', border: '#06B6D4', line: '#06B6D4', grad: ['#06B6D4', '#3B82F6'] }, // 12. Topaz Turquoise (Lam ngọc bích -> Sapphire)
      { bg: '#EEF2FF', text: '#3730A3', border: '#6366F1', line: '#6366F1', grad: ['#6366F1', '#A855F7'] }, // 13. Royal Indigo (Chàm hoàng gia -> Tím)
      { bg: '#FEFCE8', text: '#854D0E', border: '#EAB308', line: '#EAB308', grad: ['#EAB308', '#F97316'] }, // 14. Solar Yellow (Vàng nắng -> Cam)
      { bg: '#F8FAFC', text: '#334155', border: '#64748B', line: '#64748B', grad: ['#64748B', '#94A3B8'] }, // 15. Slate Steel (Xám thép -> Bạc)
      { bg: '#FAF5FF', text: '#6B21A8', border: '#A855F7', line: '#A855F7', grad: ['#A855F7', '#EC4899'] }, // 16. Purple Blossom (Hoa tử đinh hương -> Hồng)
      { bg: '#CCFBF1', text: '#134E4A', border: '#0D9488', line: '#0D9488', grad: ['#0D9488', '#10B981'] }, // 17. Deep Teal (Ngọc bích đậm -> Lục)
      { bg: '#FAE8FF', text: '#701A75', border: '#C026D3', line: '#C026D3', grad: ['#C026D3', '#E11D48'] }, // 18. Magenta Orchid (Tím phong lan -> Đỏ)
      { bg: '#FFEDD5', text: '#7C2D12', border: '#EA580C', line: '#EA580C', grad: ['#EA580C', '#EAB308'] }, // 19. Rust Orange (Cam đất -> Vàng)
      { bg: '#D1FAE5', text: '#064E3B', border: '#059669', line: '#059669', grad: ['#059669', '#14B8A6'] }, // 20. Jade Green (Xanh ngọc -> Teal)
      { bg: '#E0E7FF', text: '#312E81', border: '#4F46E5', line: '#4F46E5', grad: ['#4F46E5', '#7C3AED'] }, // 21. Deep Indigo (Chàm thẫm -> Tím hoàng gia)
      { bg: '#FFE4E6', text: '#881337', border: '#E11D48', line: '#E11D48', grad: ['#E11D48', '#FB7185'] }, // 22. Crimson Rose (Đỏ nhung -> Hồng phấn)
      { bg: '#FEF3C7', text: '#78350F', border: '#B45309', line: '#B45309', grad: ['#B45309', '#D97706'] }, // 23. Warm Ochre (Nâu hoàng thổ -> Hổ phách)
      { bg: '#F1F5F9', text: '#1E293B', border: '#475569', line: '#475569', grad: ['#475569', '#64748B'] }  // 24. Graphite (Than chì -> Xám thép)
    ];

    class MindMapEngine {
      constructor(containerElement, options) {
        if (!containerElement) {
          throw new Error('MindMapEngine yêu cầu một DOM Container hợp lệ.');
        }
        this.container = containerElement;
        this.options = Object.assign({
          readOnly: false,
          layout: 'radial', // 'radial' | 'tree'
          nodeWidth: 260, // Kích thước quy định chuẩn đồng nhất cho các ô nhánh
          nodeMinWidth: 260,
          nodeMinHeight: 38,
          horizontalGap: 85,
          verticalGap: 22,
          maxUndoSteps: 40
        }, options || {});

        this.data = null; // Cấu trúc Mind Map hiện tại
        this.layoutType = this.options.layout;
        this.selectedNodeId = null;
        this.hoveredNodeId = null;
        this.draggedNodeId = null;
        this.dropTargetNodeId = null;

        // Trạng thái Canvas (Zoom & Pan)
        this.scale = 1.0;
        this.translateX = 0;
        this.translateY = 0;
        this.isPanning = false;
        this.panStartX = 0;
        this.panStartY = 0;

        // Undo/Redo stacks
        this.historyStack = [];
        this.redoStack = [];
        this.isPerformingHistoryAction = false;

        // Bảng tra cứu node và layout cache
        this.nodeMap = new Map();
        this.layoutNodes = new Map(); // id -> { x, y, width, height, side, ... }
        this.layoutImpactZones = new Map(); // zoneId -> { id, zone, x, y, width, height, targetLayout }
        this.selectedImpactZoneId = null;
        this.selectedImpactFactorId = null;
        this.draggedImpactZoneId = null;

        // Event listeners callbacks
        this.listeners = {
          nodeSelect: [],
          nodeChange: [],
          mapChange: [],
          editStart: [],
          editEnd: [],
          impactSelect: [],
          impactChange: []
        };

        this.initDom();
        this.bindEvents();
      }

      /**
       * Khởi tạo DOM & SVG Elements
       */
      initDom() {
        this.container.innerHTML = '';
        this.container.style.position = 'relative';
        this.container.style.overflow = 'hidden';
        this.container.style.userSelect = 'none';
        this.container.style.webkitUserSelect = 'none';
        this.container.tabIndex = 0; // Để nhận sự kiện bàn phím

        // Tạo SVG chính
        this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        this.svg.setAttribute('width', '100%');
        this.svg.setAttribute('height', '100%');
        this.svg.style.position = 'absolute';
        this.svg.style.left = '0';
        this.svg.style.top = '0';
        this.svg.style.cursor = 'grab';

        // Khởi tạo defs chứa các bộ dải màu Gradient viền siêu sắc nét
        this.initSvgGradients();

        // Nhóm Viewport chứa toàn bộ các đối tượng và chịu biến đổi transform(translate, scale)
        this.viewportGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.viewportGroup.setAttribute('id', 'mme-viewport');

        // 1. Lớp Connector chính nằm dưới cùng
        this.connectionsLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.connectionsLayer.setAttribute('id', 'mme-connections-layer');

        // 2. Lớp Connector phụ nối nhánh tới Impact Zone (Dashed curved bezier)
        this.impactConnectorsLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.impactConnectorsLayer.setAttribute('id', 'mme-impact-connectors-layer');

        // 3. Lớp Impact Zones (Vùng tác động độc lập)
        this.impactZonesLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.impactZonesLayer.setAttribute('id', 'mme-impact-zones-layer');

        // 4. Lớp Nodes (Content Nodes không bị che khuất)
        this.nodesLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.nodesLayer.setAttribute('id', 'mme-nodes-layer');

        // 5. Lớp Drag Preview nằm trên cùng
        this.dragPreviewLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.dragPreviewLayer.setAttribute('id', 'mme-drag-layer');

        this.viewportGroup.appendChild(this.connectionsLayer);
        this.viewportGroup.appendChild(this.impactConnectorsLayer);
        this.viewportGroup.appendChild(this.impactZonesLayer);
        this.viewportGroup.appendChild(this.nodesLayer);
        this.viewportGroup.appendChild(this.dragPreviewLayer);
        this.svg.appendChild(this.viewportGroup);
        this.container.appendChild(this.svg);

        // In-place text editor input overlay
        this.editorOverlay = document.createElement('div');
        this.editorOverlay.className = 'mme-inline-editor';
        this.editorOverlay.style.position = 'absolute';
        this.editorOverlay.style.display = 'none';
        this.editorOverlay.style.zIndex = '100';
        this.container.appendChild(this.editorOverlay);
      }

      /**
       * Khởi tạo và đăng ký các bộ dải màu Gradient viền vào SVG <defs>
       */
      initSvgGradients() {
        if (!this.defs) {
          this.defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
          this.defs.setAttribute('id', 'mme-defs-gradients');
          this.svg.appendChild(this.defs);
        }
        this.defs.innerHTML = '';

        const addGrad = (id, c1, c2, x1 = '0%', y1 = '0%', x2 = '100%', y2 = '0%') => {
          const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
          grad.setAttribute('id', id);
          grad.setAttribute('x1', x1);
          grad.setAttribute('y1', y1);
          grad.setAttribute('x2', x2);
          grad.setAttribute('y2', y2);

          const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
          stop1.setAttribute('offset', '0%');
          stop1.setAttribute('stop-color', c1);

          const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
          stop2.setAttribute('offset', '100%');
          stop2.setAttribute('stop-color', c2);

          grad.appendChild(stop1);
          grad.appendChild(stop2);
          this.defs.appendChild(grad);
        };

        // 1. Đăng ký 24 dải màu Gradient viền tự động theo 24 Theme nhánh
        BRANCH_THEMES.forEach((theme, idx) => {
          const c1 = (theme.grad && theme.grad[0]) || theme.border;
          const c2 = (theme.grad && theme.grad[1]) || theme.border;
          addGrad(`mme-grad-theme-${idx}`, c1, c2);
        });

        // 2. Gradient đặc biệt cho Root Node (Royal Blue -> Indigo)
        addGrad('mme-grad-root', '#2563EB', '#4F46E5', '0%', '0%', '100%', '100%');

        // 3. Các bộ Preset Gradient viền tuyển chọn thời thượng cho người dùng tùy ý chọn
        const PRESETS = [
          { id: 'mme-grad-amber', c1: '#F59E0B', c2: '#EF4444' }, // Hổ Phách San Hô (như trong ảnh mẫu)
          { id: 'mme-grad-blue', c1: '#3B82F6', c2: '#06B6D4' },  // Đại Dương Lam Ngọc
          { id: 'mme-grad-purple', c1: '#8B5CF6', c2: '#EC4899' },// Tím Huyền Ảo
          { id: 'mme-grad-emerald', c1: '#10B981', c2: '#84CC16' },// Ngọc Lục Bảo Xanh Cốm
          { id: 'mme-grad-sunset', c1: '#F43F5E', c2: '#FB923C' }, // Hoàng Hôn Rực Rỡ
          { id: 'mme-grad-indigo', c1: '#6366F1', c2: '#A855F7' }, // Chàm Tím Oải Hương
          { id: 'mme-grad-gold', c1: '#EAB308', c2: '#EA580C' },   // Hoàng Kim Cam Cháy
          { id: 'mme-grad-neon', c1: '#06B6D4', c2: '#8B5CF6' }    // Cyber Neon Xanh Tím
        ];
        PRESETS.forEach(p => addGrad(p.id, p.c1, p.c2));
      }

      /**
       * Nạp dữ liệu Mind Map và render
       */
      setData(mapData, resetView) {
        if (!mapData || !mapData.root) {
          console.warn('[MindMapEngine] Dữ liệu nạp vào không hợp lệ.');
          return;
        }
        this.data = JSON.parse(JSON.stringify(mapData));
        this.initDefaultImpactData();
        if (this.data.root) {
          this.stripIcons(this.data.root);
        }
        if (this.data.layout) {
          this.layoutType = this.data.layout;
        }

        this.rebuildNodeMap();
        this.historyStack = [];
        this.redoStack = [];
        this.pushHistory('Khởi tạo');

        this.render();

        if (resetView !== false) {
          this.centerMap();
        }
      }

      /**
       * Khởi tạo cấu trúc mặc định cho Impact Data nếu chưa có
       */
      initDefaultImpactData() {
        if (!this.data) return;
        if (!this.data.impactData || typeof this.data.impactData !== 'object') {
          this.data.impactData = {
            version: 1,
            displayMode: 'zone',
            layoutMode: 'auto',
            factors: [],
            zones: [],
            links: []
          };
        } else {
          if (!Array.isArray(this.data.impactData.factors)) this.data.impactData.factors = [];
          if (!Array.isArray(this.data.impactData.zones)) this.data.impactData.zones = [];
          if (!Array.isArray(this.data.impactData.links)) this.data.impactData.links = [];
          if (!this.data.impactData.version) this.data.impactData.version = 1;
          if (!this.data.impactData.displayMode) this.data.impactData.displayMode = 'zone';
          if (!this.data.impactData.layoutMode) this.data.impactData.layoutMode = 'auto';
        }
      }

      /**
       * Lọc bỏ toàn bộ thuộc tính icon và emoji thừa khỏi các node
       */
      stripIcons(node) {
        if (!node) return;
        delete node.icon;
        if (node.text && typeof node.text === 'string') {
          node.text = node.text.replace(/^[\p{Extended_Pictographic}\u200d\uFE0F\s]+/u, '').trim() || node.text.trim();
        }
        if (Array.isArray(node.children)) {
          node.children.forEach(c => this.stripIcons(c));
        }
      }

      /**
       * Lấy dữ liệu hiện tại (deep copy)
       */
      getData() {
        if (!this.data) return null;
        const copy = JSON.parse(JSON.stringify(this.data));
        copy.layout = this.layoutType;
        return copy;
      }

      /**
       * Chuyển đổi giữa 'radial' và 'tree'
       */
      setLayout(layout) {
        if (layout !== 'radial' && layout !== 'tree') return;
        if (this.layoutType === layout) return;

        this.layoutType = layout;
        if (this.data) {
          this.data.layout = layout;
        }
        this.pushHistory('Đổi layout sang ' + layout);
        this.render();
        this.emit('mapChange', { action: 'changeLayout', layout: layout });
      }

      getLayout() {
        return this.layoutType;
      }

      /**
       * Rebuild Map lookup (id -> node reference)
       */
      rebuildNodeMap() {
        this.nodeMap.clear();
        if (!this.data || !this.data.root) return;

        const traverse = (node, parent) => {
          if (!node.id) node.id = 'node_' + Math.random().toString(36).substr(2, 9);
          this.nodeMap.set(node.id, { node: node, parent: parent });
          if (Array.isArray(node.children)) {
            node.children.forEach(child => traverse(child, node));
          } else {
            node.children = [];
          }
        };
        traverse(this.data.root, null);
      }

      /**
       * Đo chiều rộng văn bản với độ chính xác cao (Pixel Precision)
       */
      getTextWidth(text, fontSize, fontWeight) {
        if (!text) return 0;
        if (!this._measureCtx) {
          try {
            const cvs = document.createElement('canvas');
            this._measureCtx = cvs.getContext('2d');
          } catch (e) {
            this._measureCtx = null;
          }
        }
        if (this._measureCtx) {
          const fSize = fontSize || 14;
          const fWeight = fontWeight || 'normal';
          this._measureCtx.font = `${fWeight} ${fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          return this._measureCtx.measureText(text).width;
        }
        return text.length * ((fontSize || 14) * 0.58);
      }

      /**
       * Ngắt dòng khi chạm tới kích thước quy định (Word Wrap at Boundary):
       * - Văn bản điền đầy dòng cho tới khi chạm tới biên giới hạn maxTextWidth mới xuống hàng.
       * - Tự động giữ nguyên dấu xuống dòng thủ công (\n) nếu người dùng chủ động gõ Enter.
       */
      formatNodeTextToWidth(text, maxTextWidth, isRoot, fontSize, fontWeight) {
        const rawText = String(text || (isRoot ? 'CHỦ ĐỀ' : 'Ý tưởng')).trim();
        if (!rawText) return [isRoot ? 'CHỦ ĐỀ' : 'Ý tưởng'];

        const fSize = fontSize || (isRoot ? 16 : 14);
        const fWeight = fontWeight || (isRoot ? 'bold' : 'normal');

        // 1. Giữ nguyên nếu người dùng gõ Enter thủ công (vẫn wrap nếu dòng quá dài)
        if (rawText.includes('\n')) {
          const manualLines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          if (manualLines.length > 0) {
            const wrapped = [];
            for (const ml of manualLines) {
              if (this.getTextWidth(ml, fSize, fWeight) <= maxTextWidth) {
                wrapped.push(ml);
              } else {
                wrapped.push(...this.formatNodeTextToWidth(ml.replace(/\n/g, ' '), maxTextWidth, isRoot, fSize, fWeight));
              }
            }
            return wrapped;
          }
        }

        // Đo chiều rộng pixel thực tế
        const fullWidth = this.getTextWidth(rawText, fSize, fWeight);
        if (fullWidth <= maxTextWidth) {
          return [rawText];
        }

        // Ngắt dòng tuần tự theo từ khi chạm tới bờ biên maxTextWidth (không giới hạn số dòng để không tràn khung)
        const words = rawText.split(/\s+/);
        if (words.length <= 1) {
          return [rawText];
        }

        const lines = [];
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
          const word = words[i];
          const testLine = currentLine ? (currentLine + ' ' + word) : word;
          const testWidth = this.getTextWidth(testLine, fSize, fWeight);

          if (testWidth <= maxTextWidth) {
            currentLine = testLine;
          } else {
            if (currentLine) {
              lines.push(currentLine);
            }
            currentLine = word;
          }
        }
        if (currentLine) {
          lines.push(currentLine);
        }

        return lines.slice(0, 4);
      }

      /**
       * Đo kích thước node theo kích thước quy định chuẩn (Uniform Node Sizing)
       * - Độ dài (chiều rộng) của tất cả các ô nhánh là NHƯ NHAU theo đúng kích thước quy định.
       * - Văn bản bên trong điền đầy dòng cho tới khi chạm tới biên giới hạn mới xuống dòng.
       */
      measureNode(node, isRoot) {
        const fontSize = (node.style && node.style.fontSize) ? node.style.fontSize : (isRoot ? 16 : 14);
        const fontWeight = (node.style && node.style.fontWeight) || (isRoot ? 'bold' : 'normal');

        // 1. Kích thước quy định chuẩn đồng nhất cho các ô nhánh (Uniform Node Width)
        const standardWidth = this.options.nodeWidth || 260;
        let targetWidth = isRoot ? 220 : standardWidth;
        if (node.style && node.style.width) {
          targetWidth = node.style.width;
        }

        // Khoảng đệm bên trong ô: 14px lề trái
        const startX = 14;

        // Đệm bên phải: 14px lề phải, nếu có note hoặc hyperlink badge
        let rightPad = 14;
        if (node.note) rightPad += 26;
        if (node.hyperlink) rightPad += 22;

        // Chiều rộng khả dụng cho chữ bên trong trước khi chạm tới kích thước quy định
        const maxTextWidth = Math.max(targetWidth - startX - rightPad, 80);

        // Ngắt dòng: văn bản lấp đầy cho tới khi chạm biên quy định mới xuống hàng
        const lines = this.formatNodeTextToWidth(node.text, maxTextWidth, isRoot, fontSize, fontWeight);

        // Chiều cao: 1 dòng -> 38px; đa dòng -> tự động tính theo số dòng thực tế
        const lineHeight = fontSize + 4;
        const verticalPadding = isRoot ? 22 : 16;
        const nodeHeight = Math.max(Math.round(lines.length * lineHeight + verticalPadding), isRoot ? 46 : (this.options.nodeMinHeight || 38));

        return {
          width: targetWidth,
          height: nodeHeight,
          lines: lines
        };
      }

      /**
       * TÍNH TOÁN KHOẢNG CÁCH CỘT ĐỒNG NHẤT (UNIFORM COLUMN GAP)
       * Đảm bảo tất cả các thẻ cùng cấp luôn thẳng hàng dọc 100%,
       * đồng thời đủ không gian thoáng đãng cho nhãn xúc tác (>30px đệm mỗi bên).
       */
      getColumnGap(childrenList) {
        let maxGap = this.options.horizontalGap || 95;
        if (!Array.isArray(childrenList) || childrenList.length === 0) return maxGap;

        childrenList.forEach(item => {
          const node = item.child || item;
          if (node && node.connectionLabel && String(node.connectionLabel).trim()) {
            const textLen = String(node.connectionLabel).trim().length;
            const estLabelWidth = Math.max(textLen * 7.5 + 24, 52);
            const neededGap = Math.round(estLabelWidth + 64);
            if (neededGap > maxGap) {
              maxGap = neededGap;
            }
          }
        });
        return maxGap;
      }

      /**
       * TÍNH TOÁN TỌA ĐỘ BỐ CỤC (LAYOUT CALCULATION)
       */
      calculateLayout() {
        this.layoutNodes.clear();
        if (!this.data || !this.data.root) return;

        const root = this.data.root;
        const rootMeasure = this.measureNode(root, true);

        if (this.layoutType === 'radial') {
          this.calculateRadialLayout(root, rootMeasure);
        } else {
          this.calculateTreeLayout(root, rootMeasure);
        }
      }

      /**
       * Thuật toán Radial Layout (Cân bằng nhánh Trái - Phải đối xứng hoàn hảo)
       */
      calculateRadialLayout(root, rootMeasure) {
        const rootLayout = {
          id: root.id,
          node: root,
          x: -rootMeasure.width / 2,
          y: -rootMeasure.height / 2,
          width: rootMeasure.width,
          height: rootMeasure.height,
          lines: rootMeasure.lines,
          side: 'center',
          branchTheme: null,
          parentLayout: null
        };
        this.layoutNodes.set(root.id, rootLayout);

        const children = root.children || [];
        if (children.length === 0 || root.collapsed) return;

        // Phân bổ nhánh con Level 1 vào 2 bên: Phải (East) và Trái (West)
        const rightChildren = [];
        const leftChildren = [];

        children.forEach((child, idx) => {
          const themeIdx = idx % BRANCH_THEMES.length;
          const theme = Object.assign({}, BRANCH_THEMES[themeIdx], {
            gradientId: `mme-grad-theme-${themeIdx}`
          });
          if (idx % 2 === 0) {
            rightChildren.push({ child: child, theme: theme });
          } else {
            leftChildren.push({ child: child, theme: theme });
          }
        });

        // Hàm tính chiều cao cây con (Subtree Height)
        const getSubtreeHeight = (node, side) => {
          const m = this.measureNode(node, false);
          if (!node.children || node.children.length === 0 || node.collapsed) {
            return m.height;
          }
          let totalChildHeight = 0;
          node.children.forEach(c => {
            totalChildHeight += getSubtreeHeight(c, side);
          });
          totalChildHeight += (node.children.length - 1) * this.options.verticalGap;
          return Math.max(m.height, totalChildHeight);
        };

        // Tính khoảng cách cột đồng nhất cho 2 bên, đảm bảo cân xứng 2 bán cầu
        const rightGap = this.getColumnGap(rightChildren);
        const leftGap = this.getColumnGap(leftChildren);
        const radialLevel1Gap = Math.max(rightGap, leftGap, 95);

        // Đặt vị trí đệ quy cho một bên (side: 'right' | 'left')
        const layoutSide = (items, side, columnGap) => {
          let totalHeight = 0;
          const heights = items.map(item => {
            const h = getSubtreeHeight(item.child, side);
            totalHeight += h;
            return h;
          });
          totalHeight += Math.max(0, items.length - 1) * this.options.verticalGap;

          let curY = rootLayout.y + rootLayout.height / 2 - totalHeight / 2;

          items.forEach((item, idx) => {
            const child = item.child;
            const h = heights[idx];
            const m = this.measureNode(child, false);
            const childY = curY + h / 2 - m.height / 2;

            let childX = 0;
            if (side === 'right') {
              childX = rootLayout.x + rootLayout.width + columnGap;
            } else {
              childX = rootLayout.x - (columnGap + m.width);
            }

            let childTheme = item.theme;
            if (child.style && (child.style.borderColor || child.style.lineColor || child.style.backgroundColor)) {
              childTheme = {
                bg: child.style.backgroundColor || (item.theme && item.theme.bg) || '#FFFFFF',
                text: child.style.textColor || (item.theme && item.theme.text) || '#1E293B',
                border: child.style.borderColor || (item.theme && item.theme.border) || '#CBD5E1',
                line: child.style.lineColor || child.style.borderColor || (item.theme && item.theme.line) || '#94A3B8',
                gradientId: child.style.borderColor ? null : (item.theme && item.theme.gradientId)
              };
            }

            const childLayout = {
              id: child.id,
              node: child,
              x: childX,
              y: childY,
              width: m.width,
              height: m.height,
              lines: m.lines,
              side: side,
              branchTheme: childTheme,
              parentLayout: rootLayout
            };
            this.layoutNodes.set(child.id, childLayout);

            // Phân nhánh con sâu hơn
            this.layoutSubtree(child, childLayout, side, childTheme);
            curY += h + this.options.verticalGap;
          });
        };

        layoutSide(rightChildren, 'right', radialLevel1Gap);
        layoutSide(leftChildren, 'left', radialLevel1Gap);
      }

      /**
       * Bố cục đệ quy nhánh con cấp 2 trở đi
       */
      layoutSubtree(parentNode, parentLayout, side, theme) {
        if (!parentNode.children || parentNode.children.length === 0 || parentNode.collapsed) {
          return;
        }

        const getSubtreeHeight = (node) => {
          const m = this.measureNode(node, false);
          if (!node.children || node.children.length === 0 || node.collapsed) {
            return m.height;
          }
          let th = 0;
          node.children.forEach(c => { th += getSubtreeHeight(c); });
          th += (node.children.length - 1) * this.options.verticalGap;
          return Math.max(m.height, th);
        };

        let totalHeight = 0;
        const heights = parentNode.children.map(c => {
          const h = getSubtreeHeight(c);
          totalHeight += h;
          return h;
        });
        totalHeight += (parentNode.children.length - 1) * this.options.verticalGap;

        let curY = parentLayout.y + parentLayout.height / 2 - totalHeight / 2;
        const subtreeGap = this.getColumnGap(parentNode.children);

        parentNode.children.forEach((child, idx) => {
          const h = heights[idx];
          const m = this.measureNode(child, false);
          const childY = curY + h / 2 - m.height / 2;

          let childX = 0;
          if (side === 'right') {
            childX = parentLayout.x + parentLayout.width + subtreeGap;
          } else {
            childX = parentLayout.x - (subtreeGap + m.width);
          }

          // Tự động kế thừa theme của nhánh cha nếu node con chưa có style riêng
          let childTheme = theme;
          if (child.style && (child.style.borderColor || child.style.lineColor || child.style.backgroundColor)) {
            childTheme = {
              bg: child.style.backgroundColor || (theme && theme.bg) || '#FFFFFF',
              text: child.style.textColor || (theme && theme.text) || '#1E293B',
              border: child.style.borderColor || (theme && theme.border) || '#CBD5E1',
              line: child.style.lineColor || child.style.borderColor || (theme && theme.line) || '#94A3B8',
              gradientId: child.style.borderColor ? null : (theme && theme.gradientId)
            };
          }

          const childLayout = {
            id: child.id,
            node: child,
            x: childX,
            y: childY,
            width: m.width,
            height: m.height,
            lines: m.lines,
            side: side,
            branchTheme: childTheme,
            parentLayout: parentLayout
          };
          this.layoutNodes.set(child.id, childLayout);

          this.layoutSubtree(child, childLayout, side, childTheme);
          curY += h + this.options.verticalGap;
        });
      }

      /**
       * Thuật toán Tree Layout (Từ Trái sang Phải)
       */
      calculateTreeLayout(root, rootMeasure) {
        const getSubtreeHeight = (node) => {
          const m = this.measureNode(node, false);
          if (!node.children || node.children.length === 0 || node.collapsed) {
            return m.height;
          }
          let th = 0;
          node.children.forEach(c => { th += getSubtreeHeight(c); });
          th += (node.children.length - 1) * this.options.verticalGap;
          return Math.max(m.height, th);
        };

        let totalTreeHeight = 0;
        const heights = (root.children || []).map(c => {
          const h = getSubtreeHeight(c);
          totalTreeHeight += h;
          return h;
        });
        if (root.children && root.children.length > 0) {
          totalTreeHeight += (root.children.length - 1) * this.options.verticalGap;
        }
        totalTreeHeight = Math.max(rootMeasure.height, totalTreeHeight);

        const rootLayout = {
          id: root.id,
          node: root,
          x: -200,
          y: -rootMeasure.height / 2,
          width: rootMeasure.width,
          height: rootMeasure.height,
          lines: rootMeasure.lines,
          side: 'right',
          branchTheme: null,
          parentLayout: null
        };
        this.layoutNodes.set(root.id, rootLayout);

        if (!root.children || root.children.length === 0 || root.collapsed) return;

        const treeLevel1Gap = this.getColumnGap(root.children);
        let curY = -totalTreeHeight / 2;

        root.children.forEach((child, idx) => {
          const themeIdx = idx % BRANCH_THEMES.length;
          const theme = Object.assign({}, BRANCH_THEMES[themeIdx], {
            gradientId: `mme-grad-theme-${themeIdx}`
          });
          const h = heights[idx];
          const m = this.measureNode(child, false);
          const childY = curY + h / 2 - m.height / 2;
          const childX = rootLayout.x + rootLayout.width + treeLevel1Gap;

          let childTheme = theme;
          if (child.style && (child.style.borderColor || child.style.lineColor || child.style.backgroundColor)) {
            childTheme = {
              bg: child.style.backgroundColor || (theme && theme.bg) || '#FFFFFF',
              text: child.style.textColor || (theme && theme.text) || '#1E293B',
              border: child.style.borderColor || (theme && theme.border) || '#CBD5E1',
              line: child.style.lineColor || child.style.borderColor || (theme && theme.line) || '#94A3B8',
              gradientId: child.style.borderColor ? null : theme.gradientId
            };
          }

          const childLayout = {
            id: child.id,
            node: child,
            x: childX,
            y: childY,
            width: m.width,
            height: m.height,
            lines: m.lines,
            side: 'right',
            branchTheme: childTheme,
            parentLayout: rootLayout
          };
          this.layoutNodes.set(child.id, childLayout);

          this.layoutSubtree(child, childLayout, 'right', childTheme);
          curY += h + this.options.verticalGap;
        });
      }

      /**
       * VẼ ĐỒ HỌA TOÀN BỘ SƠ ĐỒ (RENDER SVG)
       */
      render() {
        if (!this.data || !this.data.root) {
          this.connectionsLayer.innerHTML = '';
          this.nodesLayer.innerHTML = '';
          if (this.impactConnectorsLayer) this.impactConnectorsLayer.innerHTML = '';
          if (this.impactZonesLayer) this.impactZonesLayer.innerHTML = '';
          return;
        }

        this.calculateLayout();
        this.calculateImpactLayout();

        this.connectionsLayer.innerHTML = '';
        if (this.impactConnectorsLayer) this.impactConnectorsLayer.innerHTML = '';
        if (this.impactZonesLayer) this.impactZonesLayer.innerHTML = '';
        this.nodesLayer.innerHTML = '';

        // 1. Vẽ tất cả Main Connectors
        this.layoutNodes.forEach(item => {
          if (item.parentLayout) {
            this.renderConnector(item.parentLayout, item);
          }
        });

        // 2. Vẽ tất cả Impact Connectors & Cross-links (nằm dưới Impact Zones)
        this.renderImpactConnectors();

        // 3. Vẽ tất cả Impact Zones (nằm dưới Content Nodes để không bao giờ che khuất Content Node)
        this.renderImpactZones();

        // 4. Vẽ tất cả Content Nodes
        this.layoutNodes.forEach(item => {
          this.renderNode(item);
        });

        this.updateTransform();
      }

      /**
       * Vẽ Connector đường cong Bezier mềm mại giữa 2 node
       */
      renderConnector(parentLayout, childLayout) {
        let x1, y1, x2, y2;
        const side = childLayout.side;

        if (side === 'right') {
          x1 = parentLayout.x + parentLayout.width;
          y1 = parentLayout.y + parentLayout.height / 2;
          x2 = childLayout.x;
          y2 = childLayout.y + childLayout.height / 2;
        } else {
          // side === 'left'
          x1 = parentLayout.x;
          y1 = parentLayout.y + parentLayout.height / 2;
          x2 = childLayout.x + childLayout.width;
          y2 = childLayout.y + childLayout.height / 2;
        }

        const dx = Math.abs(x2 - x1);
        const cpOffset = Math.max(dx * 0.5, 20);

        let cp1X, cp1Y, cp2X, cp2Y;
        if (side === 'right') {
          cp1X = x1 + cpOffset;
          cp1Y = y1;
          cp2X = x2 - cpOffset;
          cp2Y = y2;
        } else {
          cp1X = x1 - cpOffset;
          cp1Y = y1;
          cp2X = x2 + cpOffset;
          cp2Y = y2;
        }

        const pathData = `M ${x1} ${y1} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${x2} ${y2}`;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', 'none');

        const strokeColor = (childLayout.branchTheme && childLayout.branchTheme.line) || '#94A3B8';
        path.setAttribute('stroke', strokeColor);
        path.setAttribute('stroke-width', parentLayout.id === 'root' ? '2.5' : '1.8');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('class', 'mme-connector');

        this.connectionsLayer.appendChild(path);

        // Tính điểm chính giữa đường cong Bezier để đặt Khung Nhãn Kết Nối / Chất Xúc Tác
        let midX = (x1 + x2) / 2;
        let midY = (y1 + y2) / 2;
        try {
          if (typeof path.getTotalLength === 'function') {
            const totalLen = path.getTotalLength();
            if (totalLen > 0) {
              const pt = path.getPointAtLength(totalLen * 0.5);
              midX = pt.x;
              midY = pt.y;
            }
          }
        } catch (err) { }

        const connLabel = childLayout.node.connectionLabel;

        if (connLabel && String(connLabel).trim()) {
          this.renderConnectionLabel(childLayout, midX, midY, strokeColor);
        }
      }

      /**
       * Vẽ Khung Nhãn Kết Nối / Chất Xúc Tác nối đoạn ngắn vào nhánh chính
       */
      renderConnectionLabel(childLayout, midX, midY, strokeColor) {
        const text = String(childLayout.node.connectionLabel || '').trim();
        const fontSize = 11;
        const paddingX = 12;
        const labelWidth = Math.max(text.length * 7.5 + paddingX * 2, 46);
        const labelHeight = 22;

        // Chiều dài đoạn nối ngắn (stem) vươn lên phía trên từ nhánh chính
        const stemLength = 16;
        const tabBottomY = midY - stemLength;
        const tabTopY = tabBottomY - labelHeight;
        const tabLeftX = midX - labelWidth / 2;

        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        group.setAttribute('class', 'mme-conn-label-group');

        // 1. Điểm neo (anchor dot) trên nhánh chính
        const anchorDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        anchorDot.setAttribute('cx', midX);
        anchorDot.setAttribute('cy', midY);
        anchorDot.setAttribute('r', '3');
        anchorDot.setAttribute('fill', '#EF4444');
        group.appendChild(anchorDot);

        // 2. Đoạn nối ngắn (stem line) từ nhánh chính lên đáy khung nhãn
        const stemLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        stemLine.setAttribute('x1', midX);
        stemLine.setAttribute('y1', midY);
        stemLine.setAttribute('x2', midX);
        stemLine.setAttribute('y2', tabBottomY);
        stemLine.setAttribute('stroke', '#EF4444');
        stemLine.setAttribute('stroke-width', '1.5');
        stemLine.setAttribute('stroke-linecap', 'round');
        group.appendChild(stemLine);

        // 3. Khung nhãn xúc tác (Badge / Box) - ĐỎ CHỮ TRẮNG
        const tabGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        tabGroup.setAttribute('class', 'mme-conn-label');
        tabGroup.setAttribute('transform', `translate(${tabLeftX}, ${tabTopY})`);
        tabGroup.style.cursor = 'pointer';

        // Hộp viền nhãn màu đỏ tươi (#EF4444)
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('width', labelWidth);
        rect.setAttribute('height', labelHeight);
        rect.setAttribute('rx', '6');
        rect.setAttribute('ry', '6');
        rect.setAttribute('fill', '#EF4444');
        rect.setAttribute('stroke', '#DC2626');
        rect.setAttribute('stroke-width', '1.5');
        rect.style.filter = 'drop-shadow(0 2px 4px rgba(239,68,68,0.25))';

        // Chữ trong nhãn màu trắng (#FFFFFF)
        const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        txt.setAttribute('x', labelWidth / 2);
        txt.setAttribute('y', 15);
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('fill', '#FFFFFF');
        txt.setAttribute('font-size', fontSize);
        txt.setAttribute('font-weight', 'bold');
        txt.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
        txt.style.pointerEvents = 'none';
        txt.textContent = text;

        tabGroup.appendChild(rect);
        tabGroup.appendChild(txt);

        // Click vào nhãn -> chọn node con và mở properties panel
        tabGroup.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectNode(childLayout.id);
          const input = document.getElementById('prop-node-conn-label');
          if (input) {
            input.focus();
            input.select();
          }
        });

        // Double-click -> sửa nhanh nội dung nhãn
        tabGroup.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          const newLabel = prompt('Chỉnh sửa nhãn chú thích / rẽ nhánh:', text);
          if (newLabel !== null) {
            this.updateNodeProps(childLayout.id, { connectionLabel: newLabel.trim() });
          }
        });

        group.appendChild(tabGroup);
        this.connectionsLayer.appendChild(group);
      }

      // ========================================================================
      // IMPACT ZONE SYSTEM - VÙNG QUẢN LÝ CÁC YẾU TỐ TÁC ĐỘNG
      // ========================================================================

      /**
       * SMART IMPACT LAYOUT - BỐ TRÍ TỰ ĐỘNG THÔNG MINH
       * Xác định vị trí, kích thước và phân bổ không gian cho các Impact Zone
       */
      calculateImpactLayout() {
        this.layoutImpactZones.clear();
        if (!this.data || !this.data.impactData || !Array.isArray(this.data.impactData.zones)) return;

        const zones = this.data.impactData.zones;
        const factors = this.data.impactData.factors || [];
        const factorMap = new Map();
        factors.forEach(f => factorMap.set(f.id, f));

        const positionedZones = [];

        zones.forEach((zone, zIdx) => {
          const targetLayout = this.layoutNodes.get(zone.targetNodeId);
          if (!targetLayout) return; // Node mục tiêu không tồn tại hoặc đang bị thu gọn

          const isCollapsed = Boolean(zone.collapsed);
          const zoneFactorIds = Array.isArray(zone.factorIds) ? zone.factorIds : [];
          const zoneFactors = zoneFactorIds.map(fid => factorMap.get(fid)).filter(Boolean);

          // 1. Tính toán kích thước Zone
          let width = 160;
          let height = 32;

          const titleText = (zone.title || 'Yếu tố tác động').toUpperCase();
          const titleW = this.getTextWidth(titleText, 10.5, '600') + 75; // title + badge + buttons
          width = Math.max(160, Math.min(260, titleW));

          if (isCollapsed) {
            height = 32;
          } else {
            // Chiều cao khi mở rộng: Header (28px) + danh sách factors + nút thêm (24px) + padding
            let rowW = 0;
            let rows = 1;
            const maxRowW = 190;

            zoneFactors.forEach(f => {
              const chipLabel = f.text || f.name || 'CQ';
              const chipW = this.getTextWidth(chipLabel, 10, 'bold') + 20; // text + padding + delete btn
              if (rowW + chipW > maxRowW && rowW > 0) {
                rows++;
                rowW = chipW + 4;
              } else {
                rowW += chipW + 4;
              }
              width = Math.max(width, Math.min(260, chipW + 50));
            });

            const factorsHeight = zoneFactors.length > 0 ? (rows * 24 + 6) : 0;
            height = 28 + factorsHeight + 24 + 8; // header + factors + add btn + pad
          }

          // 2. Định vị tọa độ (Manual vs Auto)
          let x = 0;
          let y = 0;

          if (zone.position && zone.position.mode === 'manual' && typeof zone.position.x === 'number' && typeof zone.position.y === 'number') {
            x = zone.position.x;
            y = zone.position.y;
          } else {
            // AUTO LAYOUT
            const side = targetLayout.side || 'right';
            const nodeCenterX = targetLayout.x + targetLayout.width / 2;
            const nodeCenterY = targetLayout.y + targetLayout.height / 2;
            const isLeaf = !targetLayout.node.children || targetLayout.node.children.length === 0;
            const isAbove = (zIdx % 2 === 0);

            if (this.layoutType === 'radial') {
              if (isLeaf) {
                // Với leaf node (nhánh lá ngoài cùng): Đặt ở phía ngoài (outer side) thoáng đãng nhất
                if (side === 'right') {
                  x = targetLayout.x + targetLayout.width + 22;
                  y = nodeCenterY - (height / 2);
                } else {
                  x = targetLayout.x - width - 22;
                  y = nodeCenterY - (height / 2);
                }
              } else {
                // Với nhánh trung gian (intermediate node): Đặt phía trên/dưới có độ lệch thông minh
                x = side === 'right' ? (targetLayout.x + 20) : (targetLayout.x + targetLayout.width - width - 20);
                y = isAbove ? (targetLayout.y - height - 16) : (targetLayout.y + targetLayout.height + 16);
              }
            } else {
              // Tree Layout
              if (isLeaf) {
                x = targetLayout.x + targetLayout.width + 24;
                y = nodeCenterY - (height / 2);
              } else {
                x = targetLayout.x + targetLayout.width + 24;
                y = isAbove ? (targetLayout.y - 12) : (targetLayout.y + targetLayout.height - height + 12);
              }
            }

            // Chống va chạm thông minh với Content Nodes & các Zone khác
            let hasCollision = true;
            let attempts = 0;
            while (hasCollision && attempts < 10) {
              hasCollision = false;

              // Kiểm tra va chạm với các Content Node
              for (const [nId, nLayout] of this.layoutNodes.entries()) {
                if (this.isBoxIntersecting(x, y, width, height, nLayout.x - 6, nLayout.y - 6, nLayout.width + 12, nLayout.height + 12)) {
                  hasCollision = true;
                  y += isAbove ? -20 : 20;
                  break;
                }
              }

              // Kiểm tra va chạm với các Zone đã bố trí
              if (!hasCollision) {
                for (const pz of positionedZones) {
                  if (this.isBoxIntersecting(x, y, width, height, pz.x - 6, pz.y - 6, pz.width + 12, pz.height + 12)) {
                    hasCollision = true;
                    y += isAbove ? -22 : 22;
                    break;
                  }
                }
              }
              attempts++;
            }
          }

          const layoutItem = {
            id: zone.id,
            zone: zone,
            targetLayout: targetLayout,
            factors: zoneFactors,
            x: Math.round(x),
            y: Math.round(y),
            width: Math.round(width),
            height: Math.round(height),
            isCollapsed: isCollapsed,
            isLocked: Boolean(zone.isLocked)
          };

          positionedZones.push(layoutItem);
          this.layoutImpactZones.set(zone.id, layoutItem);
        });
      }

      isBoxIntersecting(x1, y1, w1, h1, x2, y2, w2, h2) {
        return !(x1 + w1 < x2 || x1 > x2 + w2 || y1 + h1 < y2 || y1 > y2 + h2);
      }

      /**
       * VẼ CÁC ĐƯỜNG KẾT NỐI PHỤ TỚI IMPACT ZONE VÀ CROSS-LINKS
       */
      renderImpactConnectors() {
        if (!this.impactConnectorsLayer) return;
        this.impactConnectorsLayer.innerHTML = '';

        const links = (this.data && this.data.impactData && Array.isArray(this.data.impactData.links))
          ? this.data.impactData.links : [];

        // 1. Vẽ đường kết nối chính từ Node tới Impact Zone của nó
        this.layoutImpactZones.forEach(zLayout => {
          const target = zLayout.targetLayout;
          if (!target) return;

          // Xác định điểm neo tối ưu giữa node và zone
          let p1 = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
          let p2 = { x: zLayout.x + zLayout.width / 2, y: zLayout.y + zLayout.height / 2 };

          if (zLayout.y + zLayout.height <= target.y) {
            // Zone ở trên Node
            p1 = { x: target.x + target.width / 2, y: target.y };
            p2 = { x: zLayout.x + zLayout.width / 2, y: zLayout.y + zLayout.height };
          } else if (zLayout.y >= target.y + target.height) {
            // Zone ở dưới Node
            p1 = { x: target.x + target.width / 2, y: target.y + target.height };
            p2 = { x: zLayout.x + zLayout.width / 2, y: zLayout.y };
          } else if (zLayout.x >= target.x + target.width) {
            // Zone ở bên phải Node
            p1 = { x: target.x + target.width, y: target.y + target.height / 2 };
            p2 = { x: zLayout.x, y: zLayout.y + zLayout.height / 2 };
          } else {
            // Zone ở bên trái Node
            p1 = { x: target.x, y: target.y + target.height / 2 };
            p2 = { x: zLayout.x + zLayout.width, y: zLayout.y + zLayout.height / 2 };
          }

          const dy = p2.y - p1.y;
          const dx = p2.x - p1.x;
          const cx1 = p1.x + dx * 0.2;
          const cy1 = p1.y + dy * 0.5;
          const cx2 = p2.x - dx * 0.2;
          const cy2 = p2.y - dy * 0.5;

          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', `M ${p1.x} ${p1.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p2.x} ${p2.y}`);
          path.setAttribute('stroke', '#94A3B8');
          path.setAttribute('stroke-width', '1.5');
          path.setAttribute('stroke-dasharray', '4,3');
          path.setAttribute('fill', 'none');
          path.setAttribute('class', 'mme-impact-connector');

          // Chấm tròn nhỏ neo tại node
          const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('cx', p1.x);
          dot.setAttribute('cy', p1.y);
          dot.setAttribute('r', '3');
          dot.setAttribute('fill', '#94A3B8');

          this.impactConnectorsLayer.appendChild(path);
          this.impactConnectorsLayer.appendChild(dot);
        });

        // 2. Vẽ Cross-links (Một yếu tố tác động tới nhiều nhánh)
        links.forEach(link => {
          const zLayout = this.layoutImpactZones.get(link.zoneId);
          if (!zLayout) return;

          // Nếu link trỏ tới node khác target chính của zone -> vẽ đường cross-link đặc thù
          if (link.targetNodeId && link.targetNodeId !== zLayout.zone.targetNodeId) {
            const crossNodeLayout = this.layoutNodes.get(link.targetNodeId);
            if (!crossNodeLayout) return;

            const p1 = { x: crossNodeLayout.x + crossNodeLayout.width / 2, y: crossNodeLayout.y + crossNodeLayout.height / 2 };
            const p2 = { x: zLayout.x + zLayout.width / 2, y: zLayout.y + zLayout.height / 2 };

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2 - 25; // vòng nhẹ lên trên
            path.setAttribute('d', `M ${p1.x} ${p1.y} Q ${mx} ${my}, ${p2.x} ${p2.y}`);
            path.setAttribute('stroke', '#F43F5E'); // Đỏ hồng san hô nổi bật cho cross-link
            path.setAttribute('stroke-width', '1.5');
            path.setAttribute('stroke-dasharray', '3,3');
            path.setAttribute('fill', 'none');
            path.setAttribute('class', 'mme-cross-link-connector');

            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('cx', p1.x);
            dot.setAttribute('cy', p1.y);
            dot.setAttribute('r', '3');
            dot.setAttribute('fill', '#F43F5E');

            this.impactConnectorsLayer.appendChild(path);
            this.impactConnectorsLayer.appendChild(dot);
          }
        });
      }

      /**
       * VẼ CÁC VÙNG QUẢN LÝ YẾU TỐ TÁC ĐỘNG (IMPACT ZONES)
       */
      renderImpactZones() {
        if (!this.impactZonesLayer) return;
        this.impactZonesLayer.innerHTML = '';

        const FACTOR_STYLES = {
          organization: { label: 'CQ', bg: '#FEE2E2', border: '#FCA5A5', text: '#991B1B' },
          human:        { label: 'NV', bg: '#EFF6FF', border: '#93C5FD', text: '#1E40AF' },
          condition:    { label: 'ĐK', bg: '#FEFCE8', border: '#FDE047', text: '#854D0E' },
          process:      { label: 'QT', bg: '#FAF5FF', border: '#D8B4FE', text: '#6B21A8' },
          resource:     { label: 'NL', bg: '#ECFDF5', border: '#86EFAC', text: '#065F46' },
          other:        { label: 'Khác', bg: '#F1F5F9', border: '#CBD5E1', text: '#334155' }
        };

        this.layoutImpactZones.forEach(item => {
          const isSelected = this.selectedImpactZoneId === item.id;
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.setAttribute('class', 'mme-impact-zone' + (isSelected ? ' selected' : ''));
          g.setAttribute('data-zone-id', item.id);
          g.setAttribute('transform', `translate(${item.x}, ${item.y})`);
          g.style.cursor = 'grab';

          // 1. Thẻ card bao ngoài
          const card = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          card.setAttribute('width', item.width);
          card.setAttribute('height', item.height);
          card.setAttribute('rx', '8');
          card.setAttribute('ry', '8');
          card.setAttribute('fill', '#F8FAFC');
          card.setAttribute('stroke', isSelected ? '#2563EB' : (item.isLocked ? '#94A3B8' : '#CBD5E1'));
          card.setAttribute('stroke-width', isSelected ? '2' : '1.2');
          card.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.06))';
          g.appendChild(card);

          // 2. Header Bar
          const headerG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          headerG.setAttribute('class', 'mme-impact-header');

          // Biểu tượng vùng (Nhãn vuông bo góc)
          const badgeIcon = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          badgeIcon.setAttribute('x', '8');
          badgeIcon.setAttribute('y', '7');
          badgeIcon.setAttribute('width', '16');
          badgeIcon.setAttribute('height', '16');
          badgeIcon.setAttribute('rx', '4');
          badgeIcon.setAttribute('fill', '#E2E8F0');
          headerG.appendChild(badgeIcon);

          const iconText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          iconText.setAttribute('x', '16');
          iconText.setAttribute('y', '19');
          iconText.setAttribute('text-anchor', 'middle');
          iconText.setAttribute('font-size', '10');
          iconText.setAttribute('font-weight', 'bold');
          iconText.setAttribute('fill', '#475569');
          iconText.textContent = '⚡';
          headerG.appendChild(iconText);

          // Tiêu đề vùng
          const titleText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          titleText.setAttribute('x', '28');
          titleText.setAttribute('y', '18');
          titleText.setAttribute('font-size', '10.5');
          titleText.setAttribute('font-weight', '600');
          titleText.setAttribute('fill', '#334155');
          titleText.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
          titleText.textContent = (item.zone.title || 'YẾU TỐ TÁC ĐỘNG').toUpperCase();
          headerG.appendChild(titleText);

          // Nút Thu gọn / Mở rộng ([-] / [+])
          const toggleBtn = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          toggleBtn.setAttribute('class', 'mme-impact-btn-toggle');
          toggleBtn.setAttribute('transform', `translate(${item.width - 24}, 6)`);
          toggleBtn.style.cursor = 'pointer';

          const toggleBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          toggleBg.setAttribute('width', '18');
          toggleBg.setAttribute('height', '18');
          toggleBg.setAttribute('rx', '4');
          toggleBg.setAttribute('fill', '#E2E8F0');

          const toggleTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          toggleTxt.setAttribute('x', '9');
          toggleTxt.setAttribute('y', '13');
          toggleTxt.setAttribute('text-anchor', 'middle');
          toggleTxt.setAttribute('font-size', '12');
          toggleTxt.setAttribute('font-weight', 'bold');
          toggleTxt.setAttribute('fill', '#475569');
          toggleTxt.textContent = item.isCollapsed ? '+' : '−';

          toggleBtn.appendChild(toggleBg);
          toggleBtn.appendChild(toggleTxt);
          toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleImpactZone(item.id);
          });
          headerG.appendChild(toggleBtn);

          // Nút Khóa / Mở khóa vị trí (Lock)
          const lockBtn = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          lockBtn.setAttribute('class', 'mme-impact-btn-lock');
          lockBtn.setAttribute('transform', `translate(${item.width - 46}, 6)`);
          lockBtn.style.cursor = 'pointer';

          const lockBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          lockBg.setAttribute('width', '18');
          lockBg.setAttribute('height', '18');
          lockBg.setAttribute('rx', '4');
          lockBg.setAttribute('fill', item.isLocked ? '#FEF3C7' : '#E2E8F0');

          const lockTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          lockTxt.setAttribute('x', '9');
          lockTxt.setAttribute('y', '13');
          lockTxt.setAttribute('text-anchor', 'middle');
          lockTxt.setAttribute('font-size', '10');
          lockTxt.setAttribute('fill', item.isLocked ? '#B45309' : '#64748B');
          lockTxt.textContent = item.isLocked ? '🔒' : '🔓';

          lockBtn.appendChild(lockBg);
          lockBtn.appendChild(lockTxt);
          lockBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.lockImpactZone(item.id, !item.isLocked);
          });
          headerG.appendChild(lockBtn);

          g.appendChild(headerG);

          // 3. Nội dung bên trong khi mở rộng (Expanded)
          if (!item.isCollapsed) {
            // Đường phân cách mờ
            const sep = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            sep.setAttribute('x1', '8');
            sep.setAttribute('y1', '28');
            sep.setAttribute('x2', item.width - 8);
            sep.setAttribute('y2', '28');
            sep.setAttribute('stroke', '#E2E8F0');
            sep.setAttribute('stroke-width', '1');
            g.appendChild(sep);

            // Vẽ các chip yếu tố (Factor Chips)
            let curX = 8;
            let curY = 34;

            item.factors.forEach(f => {
              const fType = FACTOR_STYLES[f.type] || FACTOR_STYLES.other;
              const fStyle = f.style || {};
              const bg = fStyle.bg || fType.bg;
              const border = fStyle.border || fType.border;
              const text = fStyle.text || fType.text;

              const label = f.text || f.name || fType.label;
              const chipW = this.getTextWidth(label, 10, 'bold') + 20;

              if (curX + chipW > item.width - 8 && curX > 8) {
                curX = 8;
                curY += 24;
              }

              const chipG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
              chipG.setAttribute('class', 'mme-impact-chip');
              chipG.setAttribute('transform', `translate(${curX}, ${curY})`);
              chipG.style.cursor = 'pointer';

              const chipRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
              chipRect.setAttribute('width', chipW);
              chipRect.setAttribute('height', '20');
              chipRect.setAttribute('rx', '4');
              chipRect.setAttribute('fill', bg);
              chipRect.setAttribute('stroke', border);
              chipRect.setAttribute('stroke-width', '1');

              const chipTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
              chipTxt.setAttribute('x', '6');
              chipTxt.setAttribute('y', '14');
              chipTxt.setAttribute('font-size', '10');
              chipTxt.setAttribute('font-weight', 'bold');
              chipTxt.setAttribute('fill', text);
              chipTxt.textContent = label;

              // Nút gỡ bỏ chip ×
              const delTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
              delTxt.setAttribute('x', chipW - 7);
              delTxt.setAttribute('y', '13.5');
              delTxt.setAttribute('text-anchor', 'middle');
              delTxt.setAttribute('font-size', '11');
              delTxt.setAttribute('fill', text);
              delTxt.setAttribute('opacity', '0.6');
              delTxt.textContent = '×';
              delTxt.style.cursor = 'pointer';

              delTxt.addEventListener('click', (e) => {
                e.stopPropagation();
                this.unlinkImpactFactor(f.id, item.zone.targetNodeId, item.id);
              });

              chipG.appendChild(chipRect);
              chipG.appendChild(chipTxt);
              chipG.appendChild(delTxt);

              // Click vào chip mở popup chỉnh sửa hoặc chọn
              chipG.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectImpactFactor(f.id, item.id);
              });

              g.appendChild(chipG);
              curX += chipW + 4;
            });

            // Nút `+ Thêm yếu tố`
            const addBtnY = item.height - 24;
            const addBtnG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            addBtnG.setAttribute('class', 'mme-impact-btn-add');
            addBtnG.setAttribute('transform', `translate(8, ${addBtnY})`);
            addBtnG.style.cursor = 'pointer';

            const addBtnRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            addBtnRect.setAttribute('width', item.width - 16);
            addBtnRect.setAttribute('height', '18');
            addBtnRect.setAttribute('rx', '4');
            addBtnRect.setAttribute('fill', '#F1F5F9');
            addBtnRect.setAttribute('stroke', '#CBD5E1');
            addBtnRect.setAttribute('stroke-width', '1');
            addBtnRect.setAttribute('stroke-dasharray', '2,2');

            const addBtnTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            addBtnTxt.setAttribute('x', (item.width - 16) / 2);
            addBtnTxt.setAttribute('y', '12.5');
            addBtnTxt.setAttribute('text-anchor', 'middle');
            addBtnTxt.setAttribute('font-size', '10');
            addBtnTxt.setAttribute('font-weight', '500');
            addBtnTxt.setAttribute('fill', '#64748B');
            addBtnTxt.textContent = '+ Thêm yếu tố';

            addBtnG.appendChild(addBtnRect);
            addBtnG.appendChild(addBtnTxt);

            addBtnG.addEventListener('click', (e) => {
              e.stopPropagation();
              if (window.App && typeof window.App.openAddFactorModal === 'function') {
                window.App.openAddFactorModal(item.id);
              }
            });

            g.appendChild(addBtnG);
          }

          // 4. Kéo thả di chuyển Zone tự do (Drag & Drop Manual Positioning)
          this.bindImpactZoneDrag(g, item);

          // Click vào Zone -> Chọn Zone và mở bảng quản lý
          g.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectImpactZone(item.id);
          });

          this.impactZonesLayer.appendChild(g);
        });
      }

      /**
       * BIND SỰ KIỆN KÉO THẢ DI CHUYỂN IMPACT ZONE (DRAG MANUAL)
       */
      bindImpactZoneDrag(zoneGroup, item) {
        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let initialZoneX = item.x;
        let initialZoneY = item.y;

        zoneGroup.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (e.target.closest('.mme-impact-btn-toggle') || e.target.closest('.mme-impact-btn-lock') || e.target.closest('.mme-impact-btn-add') || e.target.closest('.mme-impact-chip')) {
            return;
          }
          e.stopPropagation();

          this.selectImpactZone(item.id);
          startX = e.clientX;
          startY = e.clientY;
          initialZoneX = item.x;
          initialZoneY = item.y;
          isDragging = false;

          const onMouseMove = (moveEvent) => {
            const dx = (moveEvent.clientX - startX) / this.scale;
            const dy = (moveEvent.clientY - startY) / this.scale;

            if (Math.hypot(dx, dy) > 4) {
              isDragging = true;
              item.x = Math.round(initialZoneX + dx);
              item.y = Math.round(initialZoneY + dy);
              zoneGroup.setAttribute('transform', `translate(${item.x}, ${item.y})`);
              this.renderImpactConnectors();
            }
          };

          const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);

            if (isDragging) {
              // Lưu vị trí manual và đánh dấu locked
              item.zone.position = {
                mode: 'manual',
                x: item.x,
                y: item.y,
                side: 'manual'
              };
              item.zone.isLocked = true;
              this.pushHistory('Di chuyển vùng tác động');
              this.render();
              this.emit('impactChange', { action: 'move', zoneId: item.id });
              this.emit('mapChange', { action: 'moveImpactZone' });
            }
          };

          document.addEventListener('mousemove', onMouseMove);
          document.addEventListener('mouseup', onMouseUp);
        });
      }

      // ========================================================================
      // IMPACT ZONE API METHODS
      // ========================================================================

      /**
       * Thêm Impact Zone mới cho một Node
       */
      addImpactZone(targetNodeId, title) {
        this.initDefaultImpactData();
        const tId = targetNodeId || this.selectedNodeId;
        if (!tId) {
          console.warn('[MindMapEngine] Cần chọn một nhánh để tạo Vùng tác động.');
          return null;
        }

        // Kiểm tra xem nhánh này đã có Impact Zone chưa
        const existing = this.data.impactData.zones.find(z => z.targetNodeId === tId);
        if (existing) {
          this.selectImpactZone(existing.id);
          return existing;
        }

        const zoneId = 'zone_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
        const newZone = {
          id: zoneId,
          title: title || 'Yếu tố tác động',
          targetNodeId: tId,
          factorIds: [],
          collapsed: false,
          isLocked: false,
          position: {
            mode: 'auto',
            x: null,
            y: null,
            side: 'auto'
          }
        };

        this.data.impactData.zones.push(newZone);
        this.pushHistory('Thêm vùng tác động');
        this.render();
        this.selectImpactZone(zoneId);
        this.emit('impactChange', { action: 'addZone', zone: newZone });
        this.emit('mapChange', { action: 'addZone' });
        return newZone;
      }

      /**
       * Cập nhật thuộc tính của một Impact Zone
       */
      updateImpactZone(zoneId, props) {
        if (!this.data || !this.data.impactData) return;
        const zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (!zone) return;

        if (props.title !== undefined) zone.title = props.title;
        if (props.collapsed !== undefined) zone.collapsed = Boolean(props.collapsed);
        if (props.isLocked !== undefined) zone.isLocked = Boolean(props.isLocked);
        if (props.position !== undefined) zone.position = Object.assign({}, zone.position || {}, props.position);

        this.pushHistory('Cập nhật vùng tác động: ' + zone.title);
        this.render();
        this.emit('impactChange', { action: 'updateZone', zone: zone });
        this.emit('mapChange', { action: 'updateZone' });
      }

      /**
       * Xóa một Impact Zone
       */
      deleteImpactZone(zoneId) {
        if (!this.data || !this.data.impactData) return false;
        const idx = this.data.impactData.zones.findIndex(z => z.id === zoneId);
        if (idx === -1) return false;

        this.data.impactData.zones.splice(idx, 1);
        // Xóa các link liên kết trực tiếp với zone này
        this.data.impactData.links = this.data.impactData.links.filter(l => l.zoneId !== zoneId);

        if (this.selectedImpactZoneId === zoneId) {
          this.selectedImpactZoneId = null;
        }

        this.pushHistory('Xóa vùng tác động');
        this.render();
        this.emit('impactChange', { action: 'deleteZone', zoneId: zoneId });
        this.emit('mapChange', { action: 'deleteZone' });
        return true;
      }

      /**
       * Thu gọn / Mở rộng 1 Impact Zone
       */
      toggleImpactZone(zoneId) {
        if (!this.data || !this.data.impactData) return;
        const zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (!zone) return;

        zone.collapsed = !zone.collapsed;
        this.pushHistory('Thu gọn/mở rộng vùng tác động');
        this.render();
        this.emit('mapChange', { action: 'toggleImpactZone', zoneId: zoneId });
      }

      /**
       * Thu gọn hoặc mở rộng toàn bộ các Impact Zone
       */
      toggleAllImpactZones(collapsed) {
        if (!this.data || !this.data.impactData || !Array.isArray(this.data.impactData.zones)) return;
        const targetState = (collapsed !== undefined)
          ? Boolean(collapsed)
          : !this.data.impactData.zones.every(z => z.collapsed);

        this.data.impactData.zones.forEach(z => {
          z.collapsed = targetState;
        });

        this.pushHistory(targetState ? 'Thu gọn tất cả vùng tác động' : 'Mở rộng tất cả vùng tác động');
        this.render();
        this.emit('mapChange', { action: 'toggleAllImpactZones', collapsed: targetState });
      }

      /**
       * Khóa / Mở khóa vị trí tự động của Impact Zone
       */
      lockImpactZone(zoneId, isLocked) {
        if (!this.data || !this.data.impactData) return;
        const zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (!zone) return;

        zone.isLocked = Boolean(isLocked);
        if (!zone.isLocked) {
          zone.position = { mode: 'auto', x: null, y: null, side: 'auto' };
        }

        this.pushHistory(zone.isLocked ? 'Khóa vị trí vùng tác động' : 'Mở khóa tự động bố trí');
        this.render();
        this.emit('impactChange', { action: 'lockZone', zoneId: zoneId, isLocked: zone.isLocked });
        this.emit('mapChange', { action: 'lockZone' });
      }

      /**
       * Thêm yếu tố tác động mới vào Zone
       */
      addImpactFactor(zoneId, factorData) {
        this.initDefaultImpactData();
        const zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (!zone) return null;

        const factorId = 'factor_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
        const newFactor = {
          id: factorId,
          text: (factorData.text || factorData.name || 'CQ').trim(),
          name: (factorData.name || factorData.text || '').trim(),
          type: (factorData.type || 'condition').trim(),
          note: (factorData.note || '').trim(),
          style: factorData.style || {}
        };

        this.data.impactData.factors.push(newFactor);
        if (!Array.isArray(zone.factorIds)) zone.factorIds = [];
        zone.factorIds.push(factorId);

        // Tạo link liên kết
        const linkId = 'impact_link_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
        this.data.impactData.links.push({
          id: linkId,
          factorId: factorId,
          targetNodeId: zone.targetNodeId,
          zoneId: zone.id,
          relationType: 'impact'
        });

        this.pushHistory('Thêm yếu tố: ' + newFactor.text);
        this.render();
        this.emit('impactChange', { action: 'addFactor', factor: newFactor, zoneId: zoneId });
        this.emit('mapChange', { action: 'addFactor' });
        return newFactor;
      }

      /**
       * Cập nhật thông tin yếu tố tác động
       */
      updateImpactFactor(factorId, props) {
        if (!this.data || !this.data.impactData) return;
        const factor = this.data.impactData.factors.find(f => f.id === factorId);
        if (!factor) return;

        if (props.text !== undefined) factor.text = props.text.trim();
        if (props.name !== undefined) factor.name = props.name.trim();
        if (props.type !== undefined) factor.type = props.type.trim();
        if (props.note !== undefined) factor.note = props.note.trim();
        if (props.style !== undefined) factor.style = Object.assign({}, factor.style || {}, props.style);

        this.pushHistory('Cập nhật yếu tố: ' + factor.text);
        this.render();
        this.emit('impactChange', { action: 'updateFactor', factor: factor });
        this.emit('mapChange', { action: 'updateFactor' });
      }

      /**
       * Xóa hoàn toàn một yếu tố tác động khỏi hệ thống
       */
      deleteImpactFactor(factorId) {
        if (!this.data || !this.data.impactData) return false;
        const fIdx = this.data.impactData.factors.findIndex(f => f.id === factorId);
        if (fIdx === -1) return false;

        this.data.impactData.factors.splice(fIdx, 1);
        // Gỡ khỏi tất cả các zone
        this.data.impactData.zones.forEach(z => {
          if (Array.isArray(z.factorIds)) {
            z.factorIds = z.factorIds.filter(id => id !== factorId);
          }
        });
        // Gỡ khỏi tất cả các link
        this.data.impactData.links = this.data.impactData.links.filter(l => l.factorId !== factorId);

        this.pushHistory('Xóa yếu tố tác động');
        this.render();
        this.emit('impactChange', { action: 'deleteFactor', factorId: factorId });
        this.emit('mapChange', { action: 'deleteFactor' });
        return true;
      }

      /**
       * Liên kết một yếu tố tác động hiện có tới một nhánh / Zone khác (Cross-link)
       */
      linkImpactFactor(factorId, targetNodeId, zoneId) {
        this.initDefaultImpactData();
        const factor = this.data.impactData.factors.find(f => f.id === factorId);
        if (!factor) return false;

        let zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (!zone && targetNodeId) {
          zone = this.addImpactZone(targetNodeId);
        }
        if (!zone) return false;

        if (!zone.factorIds.includes(factorId)) {
          zone.factorIds.push(factorId);
        }

        const existingLink = this.data.impactData.links.find(l => l.factorId === factorId && l.targetNodeId === zone.targetNodeId && l.zoneId === zone.id);
        if (!existingLink) {
          const linkId = 'impact_link_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
          this.data.impactData.links.push({
            id: linkId,
            factorId: factorId,
            targetNodeId: zone.targetNodeId,
            zoneId: zone.id,
            relationType: 'impact'
          });
        }

        this.pushHistory('Liên kết yếu tố: ' + factor.text);
        this.render();
        this.emit('impactChange', { action: 'linkFactor', factorId: factorId, zoneId: zone.id });
        this.emit('mapChange', { action: 'linkFactor' });
        return true;
      }

      /**
       * Gỡ bỏ liên kết của yếu tố khỏi một Zone (Không xóa yếu tố gốc)
       */
      unlinkImpactFactor(factorId, targetNodeId, zoneId) {
        if (!this.data || !this.data.impactData) return false;
        const zone = this.data.impactData.zones.find(z => z.id === zoneId);
        if (zone && Array.isArray(zone.factorIds)) {
          zone.factorIds = zone.factorIds.filter(id => id !== factorId);
        }

        this.data.impactData.links = this.data.impactData.links.filter(l => !(l.factorId === factorId && l.zoneId === zoneId));

        this.pushHistory('Gỡ liên kết yếu tố');
        this.render();
        this.emit('impactChange', { action: 'unlinkFactor', factorId: factorId, zoneId: zoneId });
        this.emit('mapChange', { action: 'unlinkFactor' });
        return true;
      }

      /**
       * Chọn một Impact Zone
       */
      selectImpactZone(zoneId) {
        this.selectedImpactZoneId = zoneId;
        this.selectedImpactFactorId = null;
        const zLayout = this.layoutImpactZones.get(zoneId);

        // Bỏ chọn node nếu đang chọn
        if (this.selectedNodeId) {
          this.selectedNodeId = null;
          this.nodesLayer.querySelectorAll('.mme-node-group.selected').forEach(el => el.classList.remove('selected'));
        }

        // Cập nhật trạng thái hiển thị viền chọn cho Zone
        if (this.impactZonesLayer) {
          this.impactZonesLayer.querySelectorAll('.mme-impact-zone').forEach(el => {
            if (el.getAttribute('data-zone-id') === zoneId) {
              el.classList.add('selected');
              const card = el.querySelector('rect');
              if (card) card.setAttribute('stroke', '#2563EB');
            } else {
              el.classList.remove('selected');
              const card = el.querySelector('rect');
              if (card) card.setAttribute('stroke', '#CBD5E1');
            }
          });
        }

        this.emit('impactSelect', { zone: zLayout ? zLayout.zone : null, factors: zLayout ? zLayout.factors : [] });
      }

      /**
       * Chọn một yếu tố tác động (Factor)
       */
      selectImpactFactor(factorId, zoneId) {
        this.selectedImpactFactorId = factorId;
        this.selectedImpactZoneId = zoneId;
        const factor = (this.data && this.data.impactData && Array.isArray(this.data.impactData.factors))
          ? this.data.impactData.factors.find(f => f.id === factorId) : null;
        const zone = (this.data && this.data.impactData && Array.isArray(this.data.impactData.zones))
          ? this.data.impactData.zones.find(z => z.id === zoneId) : null;

        this.emit('impactFactorSelect', { factor: factor, zone: zone });
      }

      /**
       * Dọn dẹp các Impact Zone và links liên quan khi một node bị xóa
       */
      cleanupImpactForNode(nodeId) {
        if (!this.data || !this.data.impactData) return;
        const targetIds = new Set();
        const collect = (n) => {
          targetIds.add(n.id);
          if (Array.isArray(n.children)) n.children.forEach(collect);
        };
        const startItem = this.nodeMap.get(nodeId);
        if (startItem) collect(startItem.node);
        else targetIds.add(nodeId);

        // Lọc bỏ zones thuộc các node bị xóa
        this.data.impactData.zones = this.data.impactData.zones.filter(z => !targetIds.has(z.targetNodeId));
        // Lọc bỏ links thuộc các node bị xóa
        this.data.impactData.links = this.data.impactData.links.filter(l => !targetIds.has(l.targetNodeId));
      }

      /**
       * Vẽ một Node trực quan với text, style và hover effects
       */
      renderNode(layoutItem) {
        const node = layoutItem.node;
        const isRoot = layoutItem.id === 'root';
        const isSelected = this.selectedNodeId === node.id;
        const isDropTarget = this.dropTargetNodeId === node.id;

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'mme-node-group' + (isSelected ? ' selected' : '') + (isDropTarget ? ' drop-target' : ''));
        g.setAttribute('data-id', node.id);
        g.setAttribute('transform', `translate(${layoutItem.x}, ${layoutItem.y})`);

        // Màu sắc và style
        const customStyle = node.style || {};
        let bgColor = customStyle.backgroundColor;
        let textColor = customStyle.textColor;
        let borderColor = customStyle.borderColor;
        let borderWidth = customStyle.borderWidth || 1.5;
        let fontSize = customStyle.fontSize || (isRoot ? 16 : 14);
        let fontWeight = customStyle.fontWeight || (isRoot ? 'bold' : 'normal');

        if (isRoot) {
          bgColor = bgColor || '#2563EB';
          textColor = textColor || '#FFFFFF';
          borderColor = borderColor || '#1D4ED8';
        } else {
          // Nếu node con chưa có màu tùy biến hoặc mang màu xám mặc định, tự động đồng bộ theo branchTheme (dải màu Gradient thời thượng)
          if (!borderColor || borderColor === '#CBD5E1') {
            if (layoutItem.branchTheme && layoutItem.branchTheme.gradientId) {
              borderColor = `url(#${layoutItem.branchTheme.gradientId})`;
            } else {
              borderColor = (layoutItem.branchTheme && layoutItem.branchTheme.border) || '#CBD5E1';
            }
          }
          if (!bgColor) {
            bgColor = (layoutItem.branchTheme && layoutItem.branchTheme.bg) || '#FFFFFF';
          }
          if (!textColor) {
            textColor = (layoutItem.branchTheme && layoutItem.branchTheme.text) || '#1E293B';
          }
        }

        // 1. Hình chữ nhật bao ngoài (Node Box)
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('width', layoutItem.width);
        rect.setAttribute('height', layoutItem.height);
        rect.setAttribute('rx', isRoot ? '12' : '8');
        rect.setAttribute('ry', isRoot ? '12' : '8');
        rect.setAttribute('fill', bgColor);
        rect.setAttribute('stroke', isDropTarget ? '#2563EB' : (isSelected ? '#2563EB' : borderColor));
        rect.setAttribute('stroke-width', isSelected || isDropTarget ? '2.5' : (isRoot ? 2 : (customStyle.borderWidth || 2)));
        rect.setAttribute('stroke-width', isSelected || isDropTarget ? '2.5' : borderWidth);
        rect.setAttribute('class', 'mme-node-box');
        rect.style.cursor = 'pointer';

        // Drop shadow cho root hoặc selected
        if (isRoot || isSelected) {
          rect.style.filter = 'drop-shadow(0 4px 6px rgba(0,0,0,0.12))';
        } else {
          rect.style.filter = 'drop-shadow(0 1px 3px rgba(0,0,0,0.06))';
        }

        g.appendChild(rect);

        // 2. Nội dung Text
        const startX = 14;
        const centerY = layoutItem.height / 2;
        const lines = (layoutItem.lines && layoutItem.lines.length > 0)
          ? layoutItem.lines
          : this.formatNodeTextToWidth(node.text, layoutItem.width - 40, isRoot, fontSize, fontWeight);

        const textElem = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElem.setAttribute('x', startX);
        textElem.setAttribute('fill', textColor);
        textElem.setAttribute('font-size', fontSize);
        textElem.setAttribute('font-weight', fontWeight);
        textElem.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
        textElem.setAttribute('class', 'mme-node-text');
        textElem.style.pointerEvents = 'none';

        if (lines.length === 1) {
          textElem.setAttribute('y', centerY + (isRoot ? 5 : 4));
          textElem.textContent = lines[0];
        } else {
          const lineHeight = fontSize + 4;
          const totalTextHeight = (lines.length - 1) * lineHeight;
          const startY = centerY - (totalTextHeight / 2) + (isRoot ? 5 : 4);

          textElem.setAttribute('y', startY);

          lines.forEach((lineStr, lineIdx) => {
            const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            tspan.setAttribute('x', startX);
            if (lineIdx > 0) {
              tspan.setAttribute('dy', lineHeight);
            }
            tspan.textContent = lineStr;
            textElem.appendChild(tspan);
          });
        }

        g.appendChild(textElem);

        // 3. Badges (Note, Hyperlink)
        let badgeX = layoutItem.width - 10;

        if (node.hyperlink) {
          badgeX -= 20;
          const linkBadge = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          linkBadge.setAttribute('x', badgeX);
          linkBadge.setAttribute('y', centerY + 4);
          linkBadge.setAttribute('font-size', '12');
          linkBadge.setAttribute('class', 'mme-badge mme-link-badge');
          linkBadge.textContent = '🔗';
          linkBadge.style.cursor = 'pointer';
          linkBadge.addEventListener('mousedown', (ev) => ev.stopPropagation());
          linkBadge.addEventListener('click', (ev) => {
            ev.stopPropagation();
            window.open(node.hyperlink, '_blank');
          });
          g.appendChild(linkBadge);
        }

        if (node.note) {
          badgeX -= 24;
          const noteBadge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          noteBadge.setAttribute('class', 'mme-badge mme-note-badge');
          noteBadge.setAttribute('transform', `translate(${badgeX}, ${centerY - 10})`);
          noteBadge.setAttribute('cursor', 'pointer');

          // Vùng cảm ứng mở rộng (Hitbox) để rê chuột và bấm siêu nhạy, không trượt
          const hitbox = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          hitbox.setAttribute('x', '-4');
          hitbox.setAttribute('y', '-4');
          hitbox.setAttribute('width', '28');
          hitbox.setAttribute('height', '28');
          hitbox.setAttribute('fill', 'transparent');
          hitbox.setAttribute('class', 'mme-note-hitbox');
          noteBadge.appendChild(hitbox);

          // Nền nút note bo tròn thanh lịch
          const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          bg.setAttribute('width', '20');
          bg.setAttribute('height', '20');
          bg.setAttribute('rx', '5');
          bg.setAttribute('fill', '#FEF3C7');
          bg.setAttribute('stroke', '#F59E0B');
          bg.setAttribute('stroke-width', '1.2');
          bg.setAttribute('class', 'mme-note-badge-bg');
          noteBadge.appendChild(bg);

          // Biểu tượng ghi chú hiện đại (vector nét mảnh thanh lịch)
          const icon = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          icon.setAttribute('d', 'M5 6h10M5 10h10M5 14h6');
          icon.setAttribute('stroke', '#B45309');
          icon.setAttribute('stroke-width', '1.5');
          icon.setAttribute('stroke-linecap', 'round');
          icon.style.pointerEvents = 'none';
          noteBadge.appendChild(icon);

          const titleTip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
          titleTip.textContent = 'Ghi chú: ' + (node.note.length > 50 ? node.note.substring(0, 50) + '...' : node.note) + '\n👉 Nhấp chuột vào đây hoặc bấm phím N để xem / sửa';
          noteBadge.appendChild(titleTip);

          // Ngăn chặn xung đột với sự kiện kéo thả node
          noteBadge.addEventListener('mousedown', (ev) => {
            ev.stopPropagation();
            ev.preventDefault();
          });

          // Nhấn vào icon note -> Mở ngay khung ghi chú trên canvas sơ đồ
          noteBadge.addEventListener('click', (ev) => {
            ev.stopPropagation();
            ev.preventDefault();
            this.selectNode(node.id);
            this.openInlineNotePopover(node.id);
          });

          g.appendChild(noteBadge);
        }

        // 4. Nút Thu gọn / Mở rộng (Expand/Collapse Toggle Button)
        if (node.children && node.children.length > 0) {
          const toggleBtn = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          toggleBtn.setAttribute('class', 'mme-toggle-btn');

          let btnX = (layoutItem.side === 'left') ? -6 : layoutItem.width + 6;
          let btnY = layoutItem.height / 2;

          const btnCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          btnCircle.setAttribute('cx', btnX);
          btnCircle.setAttribute('cy', btnY);
          btnCircle.setAttribute('r', '7');
          btnCircle.setAttribute('fill', node.collapsed ? '#2563EB' : '#FFFFFF');
          btnCircle.setAttribute('stroke', '#2563EB');
          btnCircle.setAttribute('stroke-width', '1.5');
          btnCircle.style.cursor = 'pointer';

          const btnLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          btnLabel.setAttribute('x', btnX);
          btnLabel.setAttribute('y', btnY + 3);
          btnLabel.setAttribute('text-anchor', 'middle');
          btnLabel.setAttribute('font-size', '9');
          btnLabel.setAttribute('font-weight', 'bold');
          btnLabel.setAttribute('fill', node.collapsed ? '#FFFFFF' : '#2563EB');
          btnLabel.style.pointerEvents = 'none';
          btnLabel.textContent = node.collapsed ? '+' : '–';

          toggleBtn.appendChild(btnCircle);
          toggleBtn.appendChild(btnLabel);

          toggleBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.toggleCollapse(node.id);
          });

          g.appendChild(toggleBtn);
        }

        // Đăng ký tương tác trên node
        this.bindNodeEvents(g, node);

        this.nodesLayer.appendChild(g);
      }

      /**
       * Tương tác riêng cho từng node (Click, Double Click, Drag)
       */
      bindNodeEvents(nodeGroup, node) {
        let clickTimeout = null;
        let dragStarted = false;
        let startMouseX = 0;
        let startMouseY = 0;

        nodeGroup.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return; // Chỉ nhận chuột trái
          e.stopPropagation();

          this.selectNode(node.id);

          if (node.id === 'root') return; // Không kéo node gốc

          startMouseX = e.clientX;
          startMouseY = e.clientY;
          dragStarted = false;

          const onMouseMove = (moveEvent) => {
            const dist = Math.hypot(moveEvent.clientX - startMouseX, moveEvent.clientY - startMouseY);
            if (dist > 6 && !dragStarted) {
              dragStarted = true;
              this.draggedNodeId = node.id;
              this.svg.style.cursor = 'grabbing';
            }

            if (dragStarted) {
              this.updateDragPreview(moveEvent);
            }
          };

          const onMouseUp = (upEvent) => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            this.svg.style.cursor = 'grab';

            if (dragStarted) {
              this.handleDrop(node.id);
              this.draggedNodeId = null;
              this.dropTargetNodeId = null;
              this.dragPreviewLayer.innerHTML = '';
              this.render();
            }
          };

          window.addEventListener('mousemove', onMouseMove);
          window.addEventListener('mouseup', onMouseUp);
        });

        // Double-click để chỉnh sửa trực tiếp text (In-place editing)
        nodeGroup.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          this.startInPlaceEditing(node.id);
        });
      }

      /**
       * Cập nhật chỉ báo kéo thả (Drag Preview)
       */
      updateDragPreview(mouseEvent) {
        this.dragPreviewLayer.innerHTML = '';

        // Tìm node mục tiêu đang được hover qua tọa độ
        const pt = this.clientToSvgCoords(mouseEvent.clientX, mouseEvent.clientY);
        let targetId = null;

        this.layoutNodes.forEach((layout, id) => {
          if (id === this.draggedNodeId) return;
          // Kiểm tra không thả vào con cháu của chính nó
          if (this.isDescendantOf(id, this.draggedNodeId)) return;

          if (
            pt.x >= layout.x && pt.x <= layout.x + layout.width &&
            pt.y >= layout.y && pt.y <= layout.y + layout.height
          ) {
            targetId = id;
          }
        });

        if (this.dropTargetNodeId !== targetId) {
          this.dropTargetNodeId = targetId;
          // Cập nhật viền node mục tiêu
          const allGroups = this.nodesLayer.querySelectorAll('.mme-node-group');
          allGroups.forEach(grp => {
            const gid = grp.getAttribute('data-id');
            if (gid === targetId) {
              grp.classList.add('drop-target');
            } else {
              grp.classList.remove('drop-target');
            }
          });
        }

        // Vẽ ghost box đang kéo
        const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        ghost.setAttribute('x', pt.x - 40);
        ghost.setAttribute('y', pt.y - 18);
        ghost.setAttribute('width', '80');
        ghost.setAttribute('height', '36');
        ghost.setAttribute('rx', '6');
        ghost.setAttribute('fill', 'rgba(37, 99, 235, 0.2)');
        ghost.setAttribute('stroke', '#2563EB');
        ghost.setAttribute('stroke-dasharray', '4,3');
        ghost.setAttribute('stroke-width', '1.5');
        this.dragPreviewLayer.appendChild(ghost);
      }

      /**
       * Thả node vào node cha mới (Reparenting)
       */
      handleDrop(draggedId) {
        if (!this.dropTargetNodeId || this.dropTargetNodeId === draggedId) return;
        if (this.isDescendantOf(this.dropTargetNodeId, draggedId)) return;

        this.reparentChild(draggedId, this.dropTargetNodeId);
      }

      /**
       * Kiểm tra nodeB có phải là con cháu của nodeA không
       */
      isDescendantOf(potentialDescendantId, ancestorId) {
        let cur = this.nodeMap.get(potentialDescendantId);
        while (cur && cur.parent) {
          if (cur.parent.id === ancestorId) return true;
          cur = this.nodeMap.get(cur.parent.id);
        }
        return false;
      }

      /**
       * Di chuyển node con sang cha mới
       */
      reparentChild(childId, newParentId) {
        const childItem = this.nodeMap.get(childId);
        const newParentItem = this.nodeMap.get(newParentId);
        if (!childItem || !newParentItem || !childItem.parent) return;

        // 1. Xóa khỏi mảng children của cha cũ
        const oldParent = childItem.parent;
        const oldIdx = oldParent.children.findIndex(c => c.id === childId);
        if (oldIdx !== -1) {
          oldParent.children.splice(oldIdx, 1);
        }

        // 2. Thêm vào cha mới
        if (!Array.isArray(newParentItem.node.children)) {
          newParentItem.node.children = [];
        }
        newParentItem.node.children.push(childItem.node);

        this.pushHistory('Chuyển nhánh');
        this.rebuildNodeMap();
        this.render();
        this.emit('nodeChange', { action: 'reparent', nodeId: childId, newParentId: newParentId });
        this.emit('mapChange', { action: 'reparent' });
      }

      /**
       * Bật/Tắt thu gọn nhánh
       */
      toggleCollapse(nodeId) {
        const item = this.nodeMap.get(nodeId);
        if (!item) return;

        item.node.collapsed = !item.node.collapsed;
        this.render();
        this.emit('mapChange', { action: 'toggleCollapse', nodeId: nodeId });
      }

      expandAll() {
        const traverse = (node) => {
          node.collapsed = false;
          if (Array.isArray(node.children)) node.children.forEach(traverse);
        };
        if (this.data && this.data.root) {
          traverse(this.data.root);
          this.render();
          this.emit('mapChange', { action: 'expandAll' });
        }
      }

      collapseAll() {
        const traverse = (node, isRoot) => {
          if (!isRoot) node.collapsed = true;
          if (Array.isArray(node.children)) node.children.forEach(c => traverse(c, false));
        };
        if (this.data && this.data.root) {
          traverse(this.data.root, true);
          this.render();
          this.emit('mapChange', { action: 'collapseAll' });
        }
      }

      /**
       * BẬT TRÌNH SOẠN THẢO TRỰC TIẾP TRÊN NODE (In-place Text Editor)
       */
      startInPlaceEditing(nodeId) {
        const item = this.nodeMap.get(nodeId);
        const layout = this.layoutNodes.get(nodeId);
        if (!item || !layout) return;

        const node = item.node;
        this.emit('editStart', { node: node });

        // Tính vị trí màn hình từ tọa độ SVG
        const screenPt = this.svgToScreenCoords(layout.x, layout.y);
        const screenW = layout.width * this.scale;
        const screenH = layout.height * this.scale;

        this.editorOverlay.innerHTML = '';
        this.editorOverlay.style.display = 'block';
        this.editorOverlay.style.left = screenPt.x + 'px';
        this.editorOverlay.style.top = screenPt.y + 'px';
        this.editorOverlay.style.width = Math.max(screenW, 140) + 'px';
        this.editorOverlay.style.minHeight = screenH + 'px';

        const input = document.createElement('textarea');
        input.value = node.text || '';
        input.style.width = '100%';
        input.style.minHeight = Math.max(screenH, 36) + 'px';
        input.style.fontSize = ((node.style && node.style.fontSize) ? node.style.fontSize : (node.id === 'root' ? 16 : 14)) * this.scale + 'px';
        input.style.fontWeight = (node.style && node.style.fontWeight) || (node.id === 'root' ? 'bold' : 'normal');
        input.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        input.style.padding = (6 * this.scale) + 'px';
        input.style.border = '2px solid #2563EB';
        input.style.borderRadius = '8px';
        input.style.outline = 'none';
        input.style.resize = 'none';
        input.style.backgroundColor = '#FFFFFF';
        input.style.color = '#1E293B';
        input.style.boxShadow = '0 6px 16px rgba(0,0,0,0.18)';

        this.editorOverlay.appendChild(input);
        input.focus();
        input.select();

        let committed = false;
        const commit = () => {
          if (committed) return;
          committed = true;
          const newText = input.value.trim();
          this.editorOverlay.style.display = 'none';
          if (newText && newText !== node.text) {
            node.text = newText;
            this.pushHistory('Đổi tên node: ' + newText);
            this.rebuildNodeMap();
            this.render();
            this.emit('nodeChange', { action: 'editText', node: node });
            this.emit('mapChange', { action: 'editText' });
          }
          this.emit('editEnd', { node: node });
        };

        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            committed = true;
            this.editorOverlay.style.display = 'none';
            this.emit('editEnd', { node: node });
          }
        });

        input.addEventListener('blur', () => {
          commit();
        });
      }

      /**
       * Mở khung ghi chú inline trực tiếp ngay trên giao diện Mindmap (không cần mở qua thanh bên phải)
       */
      openInlineNotePopover(nodeId) {
        const targetId = nodeId || this.selectedNodeId;
        if (!targetId) return;

        // Đóng thanh thuộc tính bên phải để giao diện canvas hoàn toàn thoáng đãng
        if (window.App && window.App.ui && typeof window.App.ui.closePropertiesPanel === 'function') {
          window.App.ui.closePropertiesPanel();
        }

        const item = this.nodeMap.get(targetId);
        const layout = this.layoutNodes.get(targetId);
        if (!item) return;
        const node = item.node;

        if (!this.notePopoverOverlay) {
          this.notePopoverOverlay = document.createElement('div');
          this.notePopoverOverlay.className = 'mme-note-popover-container';
          this.container.appendChild(this.notePopoverOverlay);
        }

        const overlay = this.notePopoverOverlay;
        overlay.innerHTML = '';
        overlay.style.display = 'block';

        // Tính toán vị trí hiển thị popover neo sát cạnh node trên canvas
        const popoverWidth = 360;
        const popoverHeight = 270;
        let popoverLeft = 20;
        let popoverTop = 60;

        const contRect = this.container.getBoundingClientRect();
        const contW = contRect.width || window.innerWidth;
        const contH = contRect.height || window.innerHeight;

        if (layout) {
          const screenPt = this.svgToScreenCoords(layout.x, layout.y);
          const screenW = layout.width * this.scale;

          if (layout.side === 'left' || (screenPt.x + screenW + popoverWidth + 24 > contW)) {
            popoverLeft = screenPt.x - popoverWidth - 14;
          } else {
            popoverLeft = screenPt.x + screenW + 14;
          }

          // Nếu sang trái cũng bị âm (< 16), căn chỉnh vào vùng an toàn
          if (popoverLeft < 16 && (contW - (screenPt.x + screenW)) > popoverWidth) {
            popoverLeft = screenPt.x + screenW + 14;
          }

          popoverTop = screenPt.y - 8;

          // Khống chế không để tràn ra ngoài khung container
          popoverLeft = Math.max(16, Math.min(contW - popoverWidth - 20, popoverLeft));
          popoverTop = Math.max(16, Math.min(contH - popoverHeight - 20, popoverTop));
        } else {
          popoverLeft = (contW - popoverWidth) / 2;
          popoverTop = (contH - popoverHeight) / 2;
        }

        overlay.style.left = popoverLeft + 'px';
        overlay.style.top = popoverTop + 'px';

        // Khung thẻ Card
        const card = document.createElement('div');
        card.className = 'mme-note-card';

        // Header
        const header = document.createElement('div');
        header.className = 'mme-note-card-header';

        const titleWrap = document.createElement('div');
        titleWrap.className = 'mme-note-card-title-wrap';

        const iconDiv = document.createElement('div');
        iconDiv.className = 'mme-note-header-icon';
        iconDiv.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><rect x="2" y="2" width="16" height="16" rx="4" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/><path d="M5.5 6h9M5.5 10h9M5.5 14h6" stroke="#B45309" stroke-width="1.5" stroke-linecap="round"/></svg>';

        const textDiv = document.createElement('div');
        textDiv.className = 'mme-note-header-text';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'mme-note-card-title';
        titleSpan.textContent = 'Ghi chú nhánh';

        const nodeSpan = document.createElement('span');
        nodeSpan.className = 'mme-note-node-name';
        nodeSpan.textContent = node.text || '';
        nodeSpan.title = node.text || '';

        textDiv.appendChild(titleSpan);
        textDiv.appendChild(nodeSpan);

        titleWrap.appendChild(iconDiv);
        titleWrap.appendChild(textDiv);

        // Nút xóa nhỏ gọn thay cho nút x phía trên
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'mme-note-card-delete';
        deleteBtn.title = 'Xóa ghi chú';
        deleteBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

        header.appendChild(titleWrap);
        header.appendChild(deleteBtn);
        card.appendChild(header);

        // Body
        const body = document.createElement('div');
        body.className = 'mme-note-card-body';

        const textarea = document.createElement('textarea');
        textarea.className = 'mme-note-card-textarea';
        textarea.placeholder = 'Nhập nội dung ghi chú... (Tự động lưu khi gõ hoặc bấm ra ngoài)';
        textarea.value = node.note || '';
        body.appendChild(textarea);
        card.appendChild(body);

        // Đã bỏ toàn bộ footer cũ (nút Đóng và Lưu) theo yêu cầu
        overlay.appendChild(card);

        // Focus vào textarea
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }, 60);

        // TỰ ĐỘNG LƯU GHI CHÚ
        let noteAutosaveTimer = null;
        let lastSavedNote = (node.note || '').trim();

        const triggerNoteAutosave = () => {
          const val = textarea.value.trim();
          if (val === lastSavedNote) return;
          lastSavedNote = val;
          this.updateNodeProps(node.id, { note: val });
          if (window.App) {
            window.App.isDirty = true;
            window.App.scheduleAutosave();
            const propInput = document.getElementById('prop-node-note');
            if (propInput) propInput.value = val;
          }
        };

        textarea.addEventListener('input', () => {
          clearTimeout(noteAutosaveTimer);
          noteAutosaveTimer = setTimeout(() => {
            triggerNoteAutosave();
          }, 350);
        });

        textarea.addEventListener('blur', () => {
          clearTimeout(noteAutosaveTimer);
          triggerNoteAutosave();
        });

        // Xử lý nút xóa nhỏ gọn trên header
        deleteBtn.onclick = (e) => {
          e.stopPropagation();
          clearTimeout(noteAutosaveTimer);
          if (!textarea.value.trim() || confirm('Bạn có chắc muốn xóa ghi chú của nhánh này?')) {
            textarea.value = '';
            lastSavedNote = '';
            this.updateNodeProps(node.id, { note: '' });
            if (window.App) {
              window.App.isDirty = true;
              window.App.scheduleAutosave();
              const propInput = document.getElementById('prop-node-note');
              if (propInput) propInput.value = '';
              window.App.ui.showToast('Đã xóa ghi chú.', 'info', 1500);
            }
            this.closeInlineNotePopover();
          }
        };

        textarea.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(noteAutosaveTimer);
            triggerNoteAutosave();
            this.closeInlineNotePopover();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            clearTimeout(noteAutosaveTimer);
            triggerNoteAutosave();
            this.closeInlineNotePopover();
          }
        });

        // Ngăn chặn sự kiện click và mousedown trên popover truyền ra canvas
        card.addEventListener('mousedown', (e) => e.stopPropagation());
        card.addEventListener('click', (e) => e.stopPropagation());

        // Nhấn ra ngoài tự động thu gọn / đóng và lưu
        const handleOutsideClick = (e) => {
          if (card && !card.contains(e.target)) {
            clearTimeout(noteAutosaveTimer);
            triggerNoteAutosave();
            this.closeInlineNotePopover();
          }
        };

        setTimeout(() => {
          window.addEventListener('mousedown', handleOutsideClick);
          window.addEventListener('touchstart', handleOutsideClick);
        }, 80);

        this._notePopoverCleanup = () => {
          clearTimeout(noteAutosaveTimer);
          triggerNoteAutosave();
          window.removeEventListener('mousedown', handleOutsideClick);
          window.removeEventListener('touchstart', handleOutsideClick);
        };
      }

      /**
       * Đóng khung ghi chú inline trên canvas
       */
      closeInlineNotePopover() {
        if (this._notePopoverCleanup) {
          this._notePopoverCleanup();
          this._notePopoverCleanup = null;
        }
        if (this.notePopoverOverlay) {
          this.notePopoverOverlay.style.display = 'none';
          this.notePopoverOverlay.innerHTML = '';
        }
      }

      /**
       * CHỌN NODE
       */
      selectNode(nodeId) {
        if (this.selectedNodeId === nodeId) return;
        this.closeInlineNotePopover();
        this.selectedNodeId = nodeId;

        const allGroups = this.nodesLayer.querySelectorAll('.mme-node-group');
        allGroups.forEach(grp => {
          if (grp.getAttribute('data-id') === nodeId) {
            grp.classList.add('selected');
            const box = grp.querySelector('.mme-node-box');
            if (box) box.setAttribute('stroke', '#2563EB');
          } else {
            grp.classList.remove('selected');
            const box = grp.querySelector('.mme-node-box');
            if (box) {
              const item = this.layoutNodes.get(grp.getAttribute('data-id'));
              const custom = item && item.node && item.node.style;
              let defaultBorder = '#CBD5E1';
              if (item && item.branchTheme) {
                defaultBorder = item.branchTheme.gradientId ? `url(#${item.branchTheme.gradientId})` : item.branchTheme.border;
              }
              box.setAttribute('stroke', (custom && custom.borderColor) || defaultBorder);
            }
          }
        });

        const selectedItem = this.nodeMap.get(nodeId);
        this.emit('nodeSelect', { node: selectedItem ? selectedItem.node : null });
      }

      getSelectedNode() {
        if (!this.selectedNodeId) return null;
        const item = this.nodeMap.get(this.selectedNodeId);
        return item ? item.node : null;
      }

      /**
       * THÊM NODE CON (Tab)
       */
      addChildNode(parentId, text) {
        const pId = parentId || this.selectedNodeId || 'root';
        const parentItem = this.nodeMap.get(pId);
        if (!parentItem) return null;

        // Kế thừa phong cách và màu sắc từ nhánh cha để đảm bảo tính đồng bộ thị giác
        const parentLayout = this.layoutNodes.get(pId);
        const parentTheme = parentLayout ? parentLayout.branchTheme : null;
        let inheritedStyle = {
          backgroundColor: (parentTheme && parentTheme.bg) || '#FFFFFF',
          textColor: (parentTheme && parentTheme.text) || '#1E293B',
          borderColor: (parentTheme && parentTheme.border) || '#CBD5E1',
          lineColor: (parentTheme && parentTheme.line) || '#94A3B8',
          borderWidth: 1.5,
          fontSize: 14,
          fontWeight: 'normal'
        };
        if (pId !== 'root' && parentItem.node && parentItem.node.style) {
          inheritedStyle = Object.assign({}, inheritedStyle, parentItem.node.style);
        }

        const newNode = {
          id: 'node_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5),
          text: text || 'Ý tưởng mới',
          note: '',
          hyperlink: '',
          collapsed: false,
          style: inheritedStyle,
          children: []
        };

        if (!Array.isArray(parentItem.node.children)) {
          parentItem.node.children = [];
        }
        parentItem.node.children.push(newNode);
        parentItem.node.collapsed = false;

        this.pushHistory('Thêm nhánh con');
        this.rebuildNodeMap();
        this.render();
        this.selectNode(newNode.id);
        this.emit('nodeChange', { action: 'addChild', node: newNode, parentId: pId });
        this.emit('mapChange', { action: 'addChild' });
        // Mở ngay in-place editor cho node vừa tạo
        setTimeout(() => this.startInPlaceEditing(newNode.id), 50);
        return newNode;
      }

      /**
       * THÊM NODE CÙNG CẤP (Enter)
       */
      addSiblingNode(targetId, text) {
        const tId = targetId || this.selectedNodeId;
        if (!tId || tId === 'root') {
          // Nếu đang ở root, Enter tương đương thêm node con
          return this.addChildNode('root', text);
        }

        const item = this.nodeMap.get(tId);
        if (!item || !item.parent) return null;

        const parent = item.parent;
        const curIdx = parent.children.findIndex(c => c.id === tId);

        const newNode = {
          id: 'node_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5),
          text: text || 'Ý tưởng cùng cấp',
          note: '',
          hyperlink: '',
          collapsed: false,
          style: Object.assign({}, item.node.style || {}),
          children: []
        };

        parent.children.splice(curIdx + 1, 0, newNode);

        this.pushHistory('Thêm nhánh cùng cấp');
        this.rebuildNodeMap();
        this.render();
        this.selectNode(newNode.id);
        this.emit('nodeChange', { action: 'addSibling', node: newNode });
        this.emit('mapChange', { action: 'addSibling' });

        setTimeout(() => this.startInPlaceEditing(newNode.id), 50);
        return newNode;
      }

      /**
       * XÓA NODE (Delete / Backspace)
       */
      deleteNode(nodeId) {
        const nId = nodeId || this.selectedNodeId;
        if (!nId || nId === 'root') return false; // Không xóa root

        const item = this.nodeMap.get(nId);
        if (!item || !item.parent) return false;

        const parent = item.parent;
        const idx = parent.children.findIndex(c => c.id === nId);
        if (idx !== -1) {
          parent.children.splice(idx, 1);
        }

        this.cleanupImpactForNode(nId);
        this.pushHistory('Xóa nhánh: ' + item.node.text);
        this.rebuildNodeMap();
        this.selectNode(parent.id);
        this.render();
        this.emit('nodeChange', { action: 'deleteNode', nodeId: nId });
        this.emit('mapChange', { action: 'deleteNode' });
        return true;
      }

      /**
       * ĐỔI MÀU NODE (NỀN, VIỀN, CHỮ, ĐƯỜNG NỐI)
       */
      setNodeColor(nodeId, theme) {
        const nId = nodeId || this.selectedNodeId || 'root';
        const item = this.nodeMap.get(nId);
        if (!item || !item.node) return false;

        const node = item.node;
        if (!theme) {
          if (node.style) {
            delete node.style.backgroundColor;
            delete node.style.textColor;
            delete node.style.borderColor;
            delete node.style.lineColor;
          }
        } else {
          node.style = Object.assign({}, node.style || {}, {
            backgroundColor: theme.bg,
            textColor: theme.text || '#1E293B',
            borderColor: theme.border,
            lineColor: theme.line || theme.border
          });
        }

        this.pushHistory('Đổi màu nhánh: ' + node.text);
        this.render();
        this.emit('nodeChange', { action: 'setNodeColor', nodeId: nId });
        this.emit('mapChange', { action: 'setNodeColor' });
        return true;
      }

      /**
       * NHÂN BẢN NODE
       */
      duplicateNode(nodeId) {
        const nId = nodeId || this.selectedNodeId;
        if (!nId || nId === 'root') return null;

        const item = this.nodeMap.get(nId);
        if (!item || !item.parent) return null;

        const cloneSubtree = (node) => {
          const copy = JSON.parse(JSON.stringify(node));
          copy.id = 'node_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5);
          if (Array.isArray(copy.children)) {
            copy.children = copy.children.map(cloneSubtree);
          }
          return copy;
        };

        const dupNode = cloneSubtree(item.node);
        dupNode.text = dupNode.text + ' (Bản sao)';

        const parent = item.parent;
        const idx = parent.children.findIndex(c => c.id === nId);
        parent.children.splice(idx + 1, 0, dupNode);

        this.pushHistory('Nhân bản nhánh');
        this.rebuildNodeMap();
        this.render();
        this.selectNode(dupNode.id);
        this.emit('nodeChange', { action: 'duplicateNode', node: dupNode });
        this.emit('mapChange', { action: 'duplicateNode' });
        return dupNode;
      }

      /**
       * CẬP NHẬT THUỘC TÍNH NODE (Style, Note, Link, Icon)
       */
      updateNodeProps(nodeId, props) {
        const nId = nodeId || this.selectedNodeId;
        const item = this.nodeMap.get(nId);
        if (!item) return;

        const node = item.node;
        if (props.text !== undefined) node.text = props.text;
        if (props.note !== undefined) node.note = props.note;
        if (props.hyperlink !== undefined) node.hyperlink = props.hyperlink;
        if (props.connectionLabel !== undefined) node.connectionLabel = props.connectionLabel;
        if (props.style) {
          if (props.style.borderColor && !props.style.lineColor) {
            if (!String(props.style.borderColor).startsWith('url(')) {
              props.style.lineColor = props.style.borderColor;
            }
          }
          node.style = Object.assign({}, node.style || {}, props.style);
          // TỰ ĐỘNG LAN TRUYỀN MÀU XUỐNG TOÀN BỘ CÁC NHÁNH CON (CASCADE COLOR TO SUBTREE)
          // Áp dụng cho mọi nhánh (trừ root để giữ tính đa dạng của các cụm nhánh chính)
          if (node.id !== 'root' && props.cascadeStyle !== false && Array.isArray(node.children)) {
            const applyCascade = (c) => {
              c.style = Object.assign({}, c.style || {}, props.style);
              if (Array.isArray(c.children)) c.children.forEach(applyCascade);
            };
            node.children.forEach(applyCascade);
          }
        }

        this.pushHistory('Cập nhật thuộc tính node');
        this.render();
        this.emit('mapChange', { action: 'updateProps' });
      }

      /**
       * ĐIỀU HƯỚNG NHÁNH BẰNG 4 PHÍM MŨI TÊN (Arrow Navigation)
       */
      handleArrowNavigation(direction) {
        if (!this.selectedNodeId) return;

        const currentItem = this.nodeMap.get(this.selectedNodeId);
        const currentLayout = this.layoutNodes.get(this.selectedNodeId);
        if (!currentItem) return;

        const node = currentItem.node;
        const parent = currentItem.parent;

        if (direction === 'ArrowUp') {
          if (parent && Array.isArray(parent.children)) {
            const idx = parent.children.findIndex(c => c.id === node.id);
            if (idx > 0) {
              this.selectNode(parent.children[idx - 1].id);
            }
          }
        } else if (direction === 'ArrowDown') {
          if (parent && Array.isArray(parent.children)) {
            const idx = parent.children.findIndex(c => c.id === node.id);
            if (idx !== -1 && idx < parent.children.length - 1) {
              this.selectNode(parent.children[idx + 1].id);
            }
          }
        } else if (direction === 'ArrowRight') {
          if (this.layoutType === 'tree' || !currentLayout || currentLayout.side === 'right' || currentLayout.id === 'root') {
            // Đi vào nhánh con bên phải
            if (Array.isArray(node.children) && node.children.length > 0 && !node.collapsed) {
              this.selectNode(node.children[0].id);
            }
          } else if (currentLayout && currentLayout.side === 'left') {
            // Đang ở bên trái radial -> tiến về phía tâm (cha)
            if (parent) {
              this.selectNode(parent.id);
            }
          }
        } else if (direction === 'ArrowLeft') {
          if (this.layoutType === 'radial' && currentLayout && currentLayout.id === 'root') {
            // Đang ở root radial -> nhảy sang nhánh con bên trái (chỉ số lẻ)
            if (Array.isArray(node.children)) {
              const leftChild = node.children.find((c, i) => i % 2 !== 0);
              if (leftChild) this.selectNode(leftChild.id);
            }
          } else if (this.layoutType === 'radial' && currentLayout && currentLayout.side === 'left') {
            // Đang ở bên trái radial -> tiến sâu hơn vào con
            if (Array.isArray(node.children) && node.children.length > 0 && !node.collapsed) {
              this.selectNode(node.children[0].id);
            }
          } else {
            // Đang ở tree hoặc bên phải radial -> lùi về cha
            if (parent) {
              this.selectNode(parent.id);
            }
          }
        }
      }

      /**
       * BẬT THIẾT KẾ PHÍM TẮT BÀN PHÍM VÀ CHUỘT
       */
      bindEvents() {
        // 1. Phím tắt
        this.container.addEventListener('keydown', (e) => {
          // Nếu đang gõ trong input text editor hoặc modal thì bỏ qua
          if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

          // Undo: Ctrl+Z / Cmd+Z
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
            e.preventDefault();
            this.undo();
            return;
          }

          // Redo: Ctrl+Y hoặc Ctrl+Shift+Z
          if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
            e.preventDefault();
            this.redo();
            return;
          }

          // Thêm node con: Tab
          if (e.key === 'Tab') {
            e.preventDefault();
            this.addChildNode();
            return;
          }

          // Thêm node cùng cấp: Enter
          if (e.key === 'Enter') {
            e.preventDefault();
            this.addSiblingNode();
            return;
          }

          // Chỉnh sửa node: F2
          if (e.key === 'F2') {
            e.preventDefault();
            if (this.selectedNodeId) this.startInPlaceEditing(this.selectedNodeId);
            return;
          }

          // Xóa node: Delete hoặc Backspace
          if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            this.deleteNode();
            return;
          }

          // Điều hướng phím mũi tên (Arrow Navigation - XMind style)
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && this.selectedNodeId) {
            e.preventDefault();
            this.handleArrowNavigation(e.key);
            return;
          }

          // Phím tắt mở Ghi chú (N hoặc Alt+N khi đang chọn nhánh)
          if ((e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey) || (e.altKey && e.key.toLowerCase() === 'n')) {
            if (this.selectedNodeId) {
              e.preventDefault();
              this.openInlineNotePopover(this.selectedNodeId);
              return;
            }
          }

          // Thoát chọn hoặc đóng ghi chú: Escape
          if (e.key === 'Escape') {
            if (this.notePopoverOverlay && this.notePopoverOverlay.style.display !== 'none') {
              this.closeInlineNotePopover();
              return;
            }
            if (window.App && window.App.ui && typeof window.App.ui.closeSidebar === 'function') {
              const sb = document.getElementById('app-sidebar');
              if (sb && !sb.classList.contains('collapsed')) {
                window.App.ui.closeSidebar();
                return;
              }
            }
            this.selectedNodeId = null;
            this.render();
            this.emit('nodeSelect', { node: null });
          }
        });

        // 2. Pan Canvas bằng chuột (kéo trên nền SVG)
        this.svg.addEventListener('mousedown', (e) => {
          if (e.target === this.svg || e.target.id === 'mme-viewport' || e.target.tagName === 'svg') {
            this.closeInlineNotePopover();
            if (window.App && window.App.ui && typeof window.App.ui.closeSidebar === 'function') {
              window.App.ui.closeSidebar();
            }
            this.isPanning = true;
            this.panStartX = e.clientX - this.translateX;
            this.panStartY = e.clientY - this.translateY;
            this.svg.style.cursor = 'grabbing';
            this.selectedNodeId = null;
            this.render();
            this.emit('nodeSelect', { node: null });
          }
        });

        window.addEventListener('mousemove', (e) => {
          if (!this.isPanning) return;
          this.translateX = e.clientX - this.panStartX;
          this.translateY = e.clientY - this.panStartY;
          this.updateTransform();
        });

        window.addEventListener('mouseup', () => {
          if (this.isPanning) {
            this.isPanning = false;
            this.svg.style.cursor = 'grab';
          }
        });

        // 3. Zoom bằng con lăn chuột (Wheel)
        this.container.addEventListener('wheel', (e) => {
          e.preventDefault();
          const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
          this.zoomAtPoint(zoomFactor, e.clientX, e.clientY);
        }, { passive: false });

        // 4. Touch Events cho Điện thoại & Máy tính bảng
        let initialTouchDist = 0;
        let initialScale = 1.0;

        this.container.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            const t = e.touches[0];
            this.isPanning = true;
            this.panStartX = t.clientX - this.translateX;
            this.panStartY = t.clientY - this.translateY;
          } else if (e.touches.length === 2) {
            this.isPanning = false;
            initialTouchDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            initialScale = this.scale;
          }
        }, { passive: true });

        this.container.addEventListener('touchmove', (e) => {
          if (e.touches.length === 1 && this.isPanning) {
            const t = e.touches[0];
            this.translateX = t.clientX - this.panStartX;
            this.translateY = t.clientY - this.panStartY;
            this.updateTransform();
          } else if (e.touches.length === 2) {
            const dist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            if (initialTouchDist > 0) {
              const factor = dist / initialTouchDist;
              const newScale = Math.min(Math.max(initialScale * factor, 0.25), 2.5);
              this.scale = newScale;
              this.updateTransform();
            }
          }
        }, { passive: true });

        this.container.addEventListener('touchend', () => {
          this.isPanning = false;
          initialTouchDist = 0;
        }, { passive: true });
      }

      /**
       * Zoom tại một điểm cố định (Mouse cursor hoặc tâm)
       */
      zoomAtPoint(factor, clientX, clientY) {
        const rect = this.container.getBoundingClientRect();
        const originX = clientX !== undefined ? clientX - rect.left : rect.width / 2;
        const originY = clientY !== undefined ? clientY - rect.top : rect.height / 2;

        const newScale = Math.min(Math.max(this.scale * factor, 0.25), 3.0);
        const scaleRatio = newScale / this.scale;

        this.translateX = originX - (originX - this.translateX) * scaleRatio;
        this.translateY = originY - (originY - this.translateY) * scaleRatio;
        this.scale = newScale;

        this.updateTransform();
      }

      zoomIn() { this.zoomAtPoint(1.2); }
      zoomOut() { this.zoomAtPoint(0.8); }

      /**
       * LẤY TOÀN BỘ KHÔNG GIAN TỌA ĐỘ CỦA SƠ ĐỒ (FULL CONTENT BOUNDS)
       * Bao trọn 100% tất cả các nhánh, không phụ thuộc vào trạng thái zoom/pan hiện tại
       */
      getContentBounds(padding) {
        padding = padding !== undefined ? padding : 60;
        if (this.layoutNodes.size === 0) {
          return { x: -200, y: -150, width: 400, height: 300 };
        }

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        this.layoutNodes.forEach(item => {
          minX = Math.min(minX, item.x);
          minY = Math.min(minY, item.y);
          maxX = Math.max(maxX, item.x + item.width);
          maxY = Math.max(maxY, item.y + item.height);
        });

        // Bao gồm toàn bộ các Impact Zone vào tính toán Content Bounds
        if (this.layoutImpactZones && this.layoutImpactZones.size > 0) {
          this.layoutImpactZones.forEach(item => {
            minX = Math.min(minX, item.x);
            minY = Math.min(minY, item.y);
            maxX = Math.max(maxX, item.x + item.width);
            maxY = Math.max(maxY, item.y + item.height);
          });
        }

        return {
          x: Math.round(minX - padding),
          y: Math.round(minY - padding),
          width: Math.round((maxX - minX) + padding * 2),
          height: Math.round((maxY - minY) + padding * 2)
        };
      }

      /**
       * Vừa vặn màn hình (Fit to Screen)
       */
      fitToScreen() {
        if (this.layoutNodes.size === 0) return;

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        this.layoutNodes.forEach(item => {
          minX = Math.min(minX, item.x);
          minY = Math.min(minY, item.y);
          maxX = Math.max(maxX, item.x + item.width);
          maxY = Math.max(maxY, item.y + item.height);
        });

        // Bao gồm toàn bộ các Impact Zone vào Fit to Screen
        if (this.layoutImpactZones && this.layoutImpactZones.size > 0) {
          this.layoutImpactZones.forEach(item => {
            minX = Math.min(minX, item.x);
            minY = Math.min(minY, item.y);
            maxX = Math.max(maxX, item.x + item.width);
            maxY = Math.max(maxY, item.y + item.height);
          });
        }

        const mapWidth = maxX - minX + 80;
        const mapHeight = maxY - minY + 80;

        const rect = this.container.getBoundingClientRect();
        const panelEl = document.getElementById('app-properties-panel');
        const panelWidth = (panelEl && !panelEl.classList.contains('collapsed')) ? (panelEl.offsetWidth || 320) : 0;
        const availableWidth = Math.max(rect.width - panelWidth, 300);

        const scaleX = (availableWidth - 80) / mapWidth;
        const scaleY = (rect.height - 80) / mapHeight;

        this.scale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.3), 1.2);

        const mapCenterX = (minX + maxX) / 2;
        const mapCenterY = (minY + maxY) / 2;

        this.translateX = availableWidth / 2 - mapCenterX * this.scale;
        this.translateY = rect.height / 2 - mapCenterY * this.scale;

        this.updateTransform();
      }

      /**
       * Đưa sơ đồ về trung tâm (Center Map)
       */
      centerMap() {
        const rect = this.container.getBoundingClientRect();
        this.scale = 1.0;
        this.translateX = rect.width / 2;
        this.translateY = rect.height / 2;
        this.updateTransform();
      }

      updateTransform() {
        this.viewportGroup.setAttribute(
          'transform',
          `translate(${this.translateX}, ${this.translateY}) scale(${this.scale})`
        );
      }

      /**
       * Chuyển đổi tọa độ client sang tọa độ SVG trong viewport
       */
      clientToSvgCoords(clientX, clientY) {
        const rect = this.container.getBoundingClientRect();
        const x = (clientX - rect.left - this.translateX) / this.scale;
        const y = (clientY - rect.top - this.translateY) / this.scale;
        return { x: x, y: y };
      }

      /**
       * Chuyển đổi tọa độ SVG sang tọa độ màn hình
       */
      svgToScreenCoords(svgX, svgY) {
        const x = svgX * this.scale + this.translateX;
        const y = svgY * this.scale + this.translateY;
        return { x: x, y: y };
      }

      // ========================================================================
      // UNDO / REDO STATE MANAGEMENT
      // ========================================================================

      pushHistory(actionName) {
        if (this.isPerformingHistoryAction || !this.data || !this.data.root) return;

        const snapshot = JSON.stringify(this.data);
        this.historyStack.push(snapshot);
        if (this.historyStack.length > this.options.maxUndoSteps) {
          this.historyStack.shift();
        }
        this.redoStack = []; // Xóa redo khi có hành động mới
      }

      undo() {
        if (this.historyStack.length <= 1) return false;

        this.isPerformingHistoryAction = true;
        const current = this.historyStack.pop();
        this.redoStack.push(current);

        const previousSnapshot = this.historyStack[this.historyStack.length - 1];
        this.data = JSON.parse(previousSnapshot);
        this.rebuildNodeMap();
        this.render();
        this.isPerformingHistoryAction = false;

        this.emit('mapChange', { action: 'undo' });
        return true;
      }

      redo() {
        if (this.redoStack.length === 0) return false;

        this.isPerformingHistoryAction = true;
        const nextSnapshot = this.redoStack.pop();
        this.historyStack.push(nextSnapshot);

        this.data = JSON.parse(nextSnapshot);
        this.rebuildNodeMap();
        this.render();
        this.isPerformingHistoryAction = false;

        this.emit('mapChange', { action: 'redo' });
        return true;
      }

      canUndo() { return this.historyStack.length > 1; }
      canRedo() { return this.redoStack.length > 0; }

      // ========================================================================
      // EVENT SYSTEM
      // ========================================================================

      on(event, callback) {
        if (this.listeners[event]) {
          this.listeners[event].push(callback);
        }
      }

      off(event, callback) {
        if (this.listeners[event]) {
          this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
      }

      emit(event, data) {
        if (this.listeners[event]) {
          this.listeners[event].forEach(cb => {
            try { cb(data); } catch (e) { console.error(e); }
          });
        }
      }
    }

    window.MindMapEngine = MindMapEngine;

  })(window);