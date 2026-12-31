# UI Redesign Plan

## Purpose

Redesign the browser support console into a polished enterprise customer-support workspace. Work will proceed one task at a time; each task waits for your approval before implementation begins.

## Current UI and scope

The current interface is a single-page HTML/CSS/JavaScript app with customer chat, refund approval controls, and an agent execution trace. The redesign will use the existing frontend stack and preserve the current API and workflow behavior.

The UI must remain understandable when the app is running in preview mode and Bedrock is unavailable. The redesign will show that state clearly; it will not imply that chat is available when AWS calls are blocked.

## Design goals

- Establish clear hierarchy and a consistent enterprise visual style.
- Make chat the primary work area and keep supporting information easy to scan.
- Make refund review actions clear and deliberate.
- Present agent activity as an organized timeline rather than raw event text.
- Handle loading, empty, approval-pending, error, and degraded-preview states clearly.
- Work on desktop, tablet, and mobile widths.
- Support keyboard use, visible focus, readable text, and sufficient contrast.

## Task sequence

### Task 1 — UX and visual direction

**Status:** Complete; approved as the direction for Task 2  
**Files:** Plan only; no product files changed in this task.

- [x] Map the current operator workflow and information priority from the existing screens.
- [x] Define the visual direction: palette, typography, spacing, surfaces, and icon style.
- [x] Define desktop and mobile layout behavior.
- [x] Get your approval of this direction before implementation begins.

**Completion:** The design proposal is ready for review. Task 2 remains blocked until you approve it.

#### Proposed direction: Calm operations workspace

- **Primary workflow:** A support operator works in the conversation, sees agent activity alongside it, and handles a refund approval when one is required.
- **Visual tone:** Quiet, precise, and operational. Use a light neutral canvas, white work surfaces, dark ink text, and a restrained blue for primary actions. Reserve amber for pending review and red for rejection or errors.
- **Typography:** Use the system font stack already available in the browser, with clear size and weight differences for page title, section labels, messages, and metadata. Avoid adding a remote font dependency.
- **Spacing and surfaces:** Use a consistent 8px spacing rhythm, modest corner rounding, thin separators, and shadows only where they clarify layering. Keep the conversation as the main visual area instead of enclosing every element in a card.
- **Desktop layout:** A compact top bar with the product name and service status. Below it, give the conversation roughly two thirds of the workspace and the activity trace the remaining third. Show a pending refund decision in the conversation workspace so the operator does not lose context.
- **Mobile layout:** Keep the conversation first and full width. Stack the activity trace after it; keep refund actions together and easy to reach without horizontal scrolling.
- **Preview state:** When policy indexing is unavailable, show a compact status message that says the UI is available but AI requests may fail. Do not display raw exceptions in the customer-facing interface.
- **Icons:** Use a small consistent set of inline SVG or CSS icons only where they improve recognition; do not add an icon library just for decoration.

### Task 2 — Design foundation and app shell

**Status:** Complete; Task 3 is waiting for approval

- [x] Add reusable CSS variables for color, type scale, spacing, borders, and focus rings.
- [x] Build the application header and primary workspace layout.
- [x] Establish a responsive content structure for the existing chat and trace areas.
- [x] Replace the generic page framing with a lighter workspace shell and clear section boundaries.

**Completion:** The app has a consistent visual foundation and a responsive enterprise shell.

**Changed files:** `app/templates/index.html`, `app/static/style.css`. JavaScript behavior was left unchanged.

### Task 3 — Customer conversation workspace

**Status:** Complete; Task 4 is waiting for approval

- [x] Refine the conversation header, welcome state, message alignment, and readable message widths.
- [x] Improve the message composer, send action, disabled state, and keyboard focus behavior.
- [x] Add clear in-progress and request-failure feedback using the current API.
- [x] Preserve the current new-case behavior and conversation flow.

**Completion:** Chat is the clearest primary area and its current interactions remain intact.

**Changed files:** `app/templates/index.html`, `app/static/style.css`, `app/static/app.js`. Task 4 approval review remains visually unchanged apart from shared error styling.

### Task 4 — Refund approval experience

**Status:** Complete; Task 5 is waiting for approval

- [x] Present pending refund details in a clear review section.
- [x] Distinguish approve and reject actions and show which case they apply to.
- [x] Add pending and resolved visual states using the existing approval response.
- [x] Keep approval controls keyboard accessible and prevent accidental-looking actions.

**Completion:** Reviewers can inspect the order, amount, and reason before choosing a clearly labeled decision. The controls prevent duplicate submissions and announce progress or failure accessibly.

**Changed files:** `app/templates/index.html`, `app/static/style.css`, `app/static/app.js`.

### Task 5 — Agent activity trace

**Status:** Complete; Task 6 is waiting for approval

- [x] Replace raw event presentation with a readable chronological activity timeline.
- [x] Improve empty, populated, long-content, and scroll states.
- [x] Keep event detail readable without letting the trace compete with the conversation.
- [x] Preserve the existing `/api/events/{thread_id}` behavior.

**Completion:** Case activity now uses readable event summaries and timestamps, with expandable raw details for additional context. Empty, fetch-error, long-content, and scrolling states are covered in the interface.

**Changed files:** `app/templates/index.html`, `app/static/style.css`, `app/static/app.js`.

### Task 6 — System status and degraded preview states

**Status:** Complete; Task 7 is waiting for approval

- [x] Make the degraded preview state visible and understandable.
- [x] Explain that the UI is available while AI actions may fail, without exposing technical stack traces to customers.
- [x] Style server and request errors consistently with loading and success feedback.
- [x] Keep `/api/health` status information aligned with what the UI communicates.

**Completion:** The header and workspace notice show preview, online, or unavailable status. The health endpoint now reports the startup mode; action failures use customer-facing messages without server diagnostics.

**Changed files:** `app/main.py`, `app/templates/index.html`, `app/static/style.css`, `app/static/app.js`.

### Task 7 — Responsive and accessibility refinement

**Status:** Complete; Task 8 is waiting for approval

- [x] Refine layout for narrow screens and touch input.
- [x] Check semantic labels, heading order, keyboard operation, and visible focus.
- [x] Improve color contrast and text sizing in conversation, trace, and approval states.
- [x] Keep reduced-motion behavior available for interface transitions.

**Completion:** Narrow layouts wrap cleanly, interactive targets have larger hit areas, and keyboard users get a skip link and strong focus outlines. Status, conversation, approval, and activity regions retain semantic labels and live feedback.

**Changed files:** `app/templates/index.html`, `app/static/style.css`.

### Task 8 — Final visual polish and handoff

**Status:** Code pass complete; desktop/mobile browser review remains pending

- [x] Align spacing, typography, borders, and control states across the app.
- [ ] Review the completed screens in the browser at desktop and mobile sizes.
- [x] Summarize the changed files and remaining service limitations.

**Completion:** The source-level polish and handoff are complete. A browser review was not run in this pass, so desktop/mobile rendering still needs a visual check after starting the app. Preview mode continues to depend on the AWS and search services configured in `.env`.

**Changed files:** `app/static/style.css`, `docs/UI_REDESIGN_PLAN.md`.

## Approval workflow

- No implementation starts from this plan alone.
- Approve a task by number, for example: **“Approve Task 1.”**
- I will work on only that task, summarize the result, and wait for approval before moving to the next task.
- If a task reveals a scope change, I will update the plan before proceeding beyond the approved task.
