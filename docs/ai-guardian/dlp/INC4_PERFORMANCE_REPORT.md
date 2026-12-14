# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 PERFORMANCE REPORT
## Baseline Resource Metrics, Execution Budgets, Memory Limits, and Bundle Growth Analysis

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-12, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Engineering Baseline Resource Characterization

Prior to Increment 4 architectural additions, baseline resource and performance metrics were recorded on the active engineering branch:

### 1.1 Extension Bundle Sizes (Increment 3 Baseline)
- **Compilation Tool:** WXT v0.20.27 with Vite 8.3.8
- **Compile Time:** `1.280 seconds`
- **Output Bundles:**
  - `background.js`: `14.51 kB`
  - `content-scripts/content.js`: `27.98 kB`
  - `options.js`: `6.21 kB`
  - `manifest.json`: `1.06 kB`
  - `options.html`: `0.28 kB`
- **Total Production Footprint:** **`50.03 kB`**

### 1.2 Baseline Automated Execution Times
- Extension 45-Test Suite: `1.24 seconds`
- AI Guardian 56-Test Backend Suite: `1.85 seconds`
- Combined 101-Test Suite: `3.09 seconds`

---

## 2. Increment 4 Performance Budgets & Latency Targets

To ensure the extension introduces negligible user-perceived friction on corporate workstations, hard performance budgets are established:

```
+----------------------------------------------------------------------------------------------------+
|                                    PERFORMANCE BUDGETS & SLA TARGETS                               |
+------------------------------------+-----------------------+-----------------------+---------------+
| Operation / Execution Path         | Payload Volume / Type | Maximum Allowed (SLA) | Target Median |
+------------------------------------+-----------------------+-----------------------+---------------+
| **Synchronous Fast Path**          | Text < 4 KB           | **10 milliseconds**   | **< 3 ms**    |
| **Asynchronous Text Inspection**   | Text 4 KB to 64 KB    | **100 milliseconds**  | **< 25 ms**   |
| **Large Text Paste**               | Text 64 KB to 1 MB    | **500 milliseconds**  | **< 120 ms**  |
| **Plain Text / CSV Attachment**    | File 1 MB to 10 MB    | **1,000 milliseconds**| **< 350 ms**  |
| **Structured Document (PDF/DOCX)** | File 1 MB to 10 MB    | **1,500 milliseconds**| **< 600 ms**  |
| **Policy JWS Signature Verify**    | Policy Package v2     | **50 milliseconds**   | **< 12 ms**   |
| **Telemetry Egress Filter**        | Event JSON            | **2 milliseconds**    | **< 0.5 ms**  |
+------------------------------------+-----------------------+-----------------------+---------------+
```

---

## 3. Main-Thread Responsiveness & W3C Long Task Avoidance

Modern web applications degrade severely if scripts occupy the browser main thread for longer than 50 milliseconds (classified as a "Long Task" under the W3C Performance Timeline API).

### 3.1 Content Script Minimization
- The Content Script contains **only** the fast-path regex engine, event listeners, DOM redaction write-back, and UI explainability banners.
- Heavy dependencies (ZIP extractors, PDF parsers, XML parsers, large tenant dictionaries) are **strictly prohibited** from the Content Script bundle.
- Any operation exceeding 10 ms on the main thread is terminated and routed to the asynchronous background worker.

### 3.2 Offscreen Worker Process Isolation
- Attachment decompression and parsing execute inside the Offscreen Document context, running on a separate browser task thread.
- Even if a 10 MB PDF takes 1,200 ms to decompress and parse, the user's browser tab remains 100% fluid, responsive to scrolling, typing, and tab switching.

---

## 4. Hardware Resource Limits & Bundle Growth Constraints

### 4.1 Process Memory Quotas
- **Content Script Memory Overhead:** $\le 5$ MB per active browser tab.
- **Background Service Worker Memory:** $\le 30$ MB heap.
- **Offscreen Worker Sandboxed Heap:** Capped at **64 MB**. If memory allocation crosses 64 MB during attachment processing, the offscreen document is immediately destroyed via `chrome.offscreen.closeDocument()`.

### 4.2 Projected Bundle Size Growth Constraints
- **Content Script Target:** Max **35.0 kB** (Increment 3 baseline: 27.98 kB; maximum permitted growth: $+7.02$ kB).
- **Background Worker Target:** Max **25.0 kB** (Increment 3 baseline: 14.51 kB).
- **Offscreen Document Bundle:** Max **150.0 kB** (New isolated entrypoint containing PDF and ZIP/XML parsers).
- **Total Combined Extension Distribution:** Under **250 kB** (compressed zip distribution under 80 kB).
