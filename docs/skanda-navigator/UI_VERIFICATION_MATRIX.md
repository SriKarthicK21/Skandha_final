# SKANDA NAVIGATOR: UI VERIFICATION MATRIX
## Interactive Control Mapping, State Machine Handlers & Error State Verification — Phase NAV-0

---

### 1. Interactive Control & API Binding Matrix

| UI Component | Visible Control / Element | Target Route / Action | Underlying API Endpoint | Designed Empty / Loading / Error States |
| :--- | :--- | :--- | :--- | :--- |
| **ExperienceModeSelector** | Mode Radio Buttons (Guided, Professional, Consultant) | Switch user display preference | `PUT /api/v1/navigator/preferences` | *Loading:* Inline spinner; *Error:* Toast notification with retry; *Forbidden:* N/A (all users can change own mode). |
| **NavigatorTopBarWidget** | "Guided Tours" Dropdown Button | Display list of module tours | `GET /api/v1/navigator/tours` | *Empty:* "No tours available for this page"; *Loading:* Skeleton pills; *Error:* Warning badge "Tours offline". |
| **ProductTourOverlay** | "Next" / "Continue" Button | Advance to next tour step | `POST /api/v1/navigator/tours/:code/progress` | *Loading:* Button disabled with loading pulse; *Error:* Step advances locally, retries in background. |
| **ProductTourOverlay** | "Skip Tour" / "Exit" Button | Terminate active walkthrough | `POST /api/v1/navigator/tours/:code/progress` (`isSkipped=true`) | *Confirmation:* Modal prompt "Resume anytime from the Help menu". |
| **ContextualGuidanceDrawer** | Expand / Collapse Toggle (`?` Hotkey) | Open drawer for current route | `GET /api/v1/navigator/guidance` | *Empty:* "No specific guidance for this view; refer to General GRC Guide"; *Loading:* Skeleton text blocks. |
| **ContextualGuidanceDrawer** | External Regulation Hyperlink | Navigate to official standard | External URL (Allowlisted) | *Security Check:* Verified against HTTPS regulatory allowlist; opens in new tab with `rel="noopener noreferrer"`. |
| **NextBestActionBanner** | "Take Action" Primary CTA | Navigate to target workflow route | Client Router (`navigate(rec.targetRoute)`) | *Disabled:* If user lacks permissions to target route, CTA is hidden and reason displayed. |
| **NextBestActionBanner** | "Dismiss" Action | Dismiss recommendation card | `POST /api/v1/navigator/recommendations/:id/dismiss` | *Prompt:* Mandatory modal requiring justification text ($\ge 10$ chars); updates list on success. |
| **NextBestActionBanner** | "Postpone" Action | Snooze card for 7/14/30 days | `POST /api/v1/navigator/recommendations/:id/postpone` | *Dropdown:* Select snooze duration; cards fades out on submit. |
| **GuidedTaskWorkspace** | "Save Draft" Button | Save in-progress form inputs | Owning Module Draft API (e.g. `POST /api/v1/risk/draft`) | *Loading:* "Saving draft..."; *Success:* Green badge with timestamp "Draft saved at HH:MM:SS". |
| **GuidedTaskWorkspace** | "Submit for Review" CTA | Advance task to Four-Eyes review | UCME-1E Task Review API (`POST /api/v1/implementations/tasks/:id/submit`) | *Validation:* Validates all required inputs; returns field errors inline; *Error:* 403 if submitter is approver. |
| **AIAssistantWidget** | "Ask AI Guidance" Input | Prompt contextual query | `POST /api/v1/ai/chat` (via `AIGateway.ts`) | *Mode P Active:* Displays styled notice "AI Assistance is currently unavailable pending provider authorization". |

---

### 2. State Machine Coverage Verification

Every visible Navigator UI screen is verified across the complete set of five standard lifecycle states:
1. **Loading State:** Skeleton blocks matching target geometry (`PremiumSkeleton`), preventing cumulative layout shift (CLS).
2. **Empty State:** Clean, illustrated empty view (`PremiumEmptyState`) explaining why no data exists and offering an actionable start CTA.
3. **Error State:** Human-readable error message with correlation ID, retry button, and fallback instructions.
4. **Forbidden State (403):** Explains required role / permission without leaking underlying resource existence.
5. **Not-Yet-Available State:** Used for Mode P AI features and un-adopted frameworks, explaining prerequisite dependencies honestly.
