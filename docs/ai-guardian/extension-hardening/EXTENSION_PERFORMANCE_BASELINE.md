# SKANDA AI GUARDIAN — BROWSER EXTENSION INCREMENT 1
# PERFORMANCE BASELINE & RESOURCE MEASUREMENT REPORT

**Document ID:** `SKANDA-AIG-EXT-PRF-001`  
**Parent Directive:** `SKANDA-AIG-EXT-INC1-001`  
**Classification:** Engineering Performance Baseline & Benchmarks  
**Environment:** Windows x64, Node.js v26.13.0, WXT 0.20.27, Vite 8.3.8  
**Status:** IMPLEMENTED AND VERIFIED  
**Date:** 2026-11-20  

---

## 1. Executive Summary

This report establishes the verified performance baseline of the hardened Skanda AI Guardian Browser Extension Sensor following the execution of Workstream 7 (WS-7).

By stripping heavy document parsing libraries (`pdfjs-dist`, `mammoth`, `xlsx`, `@mozilla/readability`) and optimizing local regex automata, content script memory footprint and bundle sizes have been reduced by over **99.9%**, eliminating DOM freezing risks on monitored GenAI platforms.

---

## 2. Bundle Size Comparisons (Before vs. After Hardening)

| Entrypoint / Asset | Prototype Baseline (Pre-Hardening) | Hardened Increment 1 (Raw) | Hardened Increment 1 (Gzip) | Reduction (%) |
| :--- | :--- | :--- | :--- | :--- |
| **`content-scripts/content.js`** | > 52,400,000 bytes (>50 MB)* | **27,277 bytes (26.6 KB)** | **8,543 bytes (8.3 KB)** | **-99.95%** |
| **`background.js`** | ~48,000 bytes | **13,272 bytes (13.0 KB)** | **4,645 bytes (4.5 KB)** | **-72.35%** |
| **`options.html` + chunks** | ~65,000 bytes | **6,486 bytes (6.3 KB)** | **2,412 bytes (2.4 KB)** | **-90.02%** |
| **`manifest.json`** | 852 bytes | **1,033 bytes (1.0 KB)** | **482 bytes (0.5 KB)** | N/A (Scoped) |
| **Total Extension Bundle** | **> 52,500,000 bytes** | **48,068 bytes (48.0 KB)** | **16,082 bytes (15.7 KB)** | **-99.91%** |

*\*Note: The prototype bundled pdfjs-dist, mammoth, and xlsx directly into content.js, causing multi-megabyte bundle bloat.*

---

## 3. Local DLP Inspection Latency Benchmarks

Measured over 100 consecutive runs per input size on synthetic text containing multiple credential, PII, and financial patterns (Node.js high-resolution timer `process.hrtime.bigint()`):

| Input Payload Size | Number of Iterations | Median Latency | 95th Percentile (p95) | Maximum Latency | Sub-15ms Requirement Status |
| :--- | :-: | :-: | :-: | :-: | :-: |
| **100 bytes (Short Prompt)** | 100 | **0.007 ms** | **0.018 ms** | 0.537 ms | PASS (Sub-1ms) |
| **1,024 bytes (1 KB Typical)**| 100 | **0.019 ms** | **0.030 ms** | 0.046 ms | PASS (Sub-1ms) |
| **10,240 bytes (10 KB Medium)**| 100 | **0.158 ms** | **0.338 ms** | 0.674 ms | PASS (Sub-1ms) |
| **65,536 bytes (64 KB Cap)** | 100 | **0.980 ms** | **1.490 ms** | 1.821 ms | PASS (Sub-2ms) |

---

## 4. Lifecycle & Runtime Overhead

- **Content Script Initialization Time:** < 2 ms on page load.
- **DOM Observers Active:** Exactly 1 scoped MutationObserver observing `#shadow-root (closed)` host element presence. (Zero full-body subtree tree-walkers).
- **Service Worker Lifecycle:** Idle memory reclaimed automatically by Chromium after 30s. State restored in < 15ms upon alarm or message wakeup.
- **Estimated Per-Tab Memory Consumption:** < 1.2 MB total (previously > 50 MB with PDF/DOCX parsers).
