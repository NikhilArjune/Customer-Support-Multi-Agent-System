let thread = null;
let requestPending = false;
let serviceMode = 'checking';

const chat = document.querySelector('#chat');
const events = document.querySelector('#events');
const approval = document.querySelector('#approval');
const approvalOutcome = document.querySelector('#approval-outcome');
const approvalStatus = document.querySelector('#approval-status');
const approveButton = document.querySelector('#yes');
const rejectButton = document.querySelector('#no');
const form = document.querySelector('#form');
const input = document.querySelector('#question');
const send = document.querySelector('#send');
const newCase = document.querySelector('#new');
const serviceStatusMark = document.querySelector('#service-status-mark');
const serviceStatusLabel = document.querySelector('#service-status-label');
const serviceNotice = document.querySelector('#service-notice');
const serviceNoticeTitle = document.querySelector('#service-notice-title');
const serviceNoticeMessage = document.querySelector('#service-notice-message');

function setServiceStatus(mode) {
  const labels = {
    checking: 'Checking status',
    online: 'Workspace online',
    preview: 'Preview mode',
    unavailable: 'Status unavailable',
    issue: 'Support action issue',
  };
  serviceStatusMark.className = `context-mark status-${mode}`;
  serviceStatusLabel.textContent = labels[mode] || labels.unavailable;

  const notices = {
    preview: {
      title: 'Preview mode',
      message: 'The workspace UI is available. AI-powered chat and policy search may fail until the connected cloud services are available.',
    },
    unavailable: {
      title: 'Service status unavailable',
      message: 'The workspace is open, but support actions may be unavailable because service status could not be reached.',
    },
    issue: {
      title: 'A support action could not be completed',
      message: 'A connected AI or search service may be unavailable. Please try again shortly.',
    },
  };
  const notice = notices[mode];
  serviceNotice.classList.toggle('unavailable', mode === 'unavailable' || mode === 'issue');
  serviceNotice.classList.toggle('hidden', !notice);
  if (notice) {
    serviceNoticeTitle.textContent = notice.title;
    serviceNoticeMessage.textContent = notice.message;
  }
}

async function loadServiceStatus() {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) throw new Error('Health request failed.');
    const health = await response.json();
    serviceMode = health.status === 'preview' || !health.knowledge_ready
      ? 'preview'
      : health.ok ? 'online' : 'unavailable';
  } catch {
    serviceMode = 'unavailable';
  }
  setServiceStatus(serviceMode);
}

function bubble(text, className, role = '') {
  const element = document.createElement('div');
  element.className = `bubble ${className}`;
  element.textContent = text;
  if (role) element.setAttribute('role', role);
  chat.append(element);
  chat.scrollTop = chat.scrollHeight;
  return element;
}

async function post(url, data) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch {
    const error = new Error('Could not reach the support service. Check that the server is running and try again.');
    error.status = 0;
    throw error;
  }

  let result = {};
  try {
    result = await response.json();
  } catch {
    // Keep a clear fallback when the server response is not JSON.
  }

  if (!response.ok) {
    const error = new Error(
      typeof result.detail === 'string' ? result.detail : 'The request could not be completed.'
    );
    error.status = response.status;
    throw error;
  }
  return result;
}

function setRequestPending(pending) {
  requestPending = pending;
  input.disabled = pending;
  send.disabled = pending || !input.value.trim();
  newCase.disabled = pending;
  form.setAttribute('aria-busy', String(pending));
  chat.setAttribute('aria-busy', String(pending));
  send.textContent = pending ? 'Sending...' : 'Send';
}

async function refresh() {
  if (!thread) return;
  const activeThread = thread;
  events.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(`/api/events/${encodeURIComponent(activeThread)}`);
    if (!response.ok) throw new Error('Activity request failed.');
    const rows = await response.json();
    if (activeThread !== thread) return;
    events.replaceChildren();

    if (!rows.length) {
      showActivityMessage('No activity has been recorded for this case yet.');
      return;
    }

    rows.forEach((item) => {
      const entry = document.createElement('article');
      entry.className = 'event';

      const marker = document.createElement('span');
      marker.className = 'event-marker';
      marker.setAttribute('aria-hidden', 'true');

      const content = document.createElement('div');
      content.className = 'event-content';

      const heading = document.createElement('div');
      heading.className = 'event-heading';
      const label = document.createElement('h3');
      label.textContent = eventSummary(item);
      heading.append(label);

      if (item.created_at) {
        const time = document.createElement('time');
        time.dateTime = item.created_at;
        const date = new Date(item.created_at);
        time.textContent = Number.isNaN(date.getTime())
          ? item.created_at
          : new Intl.DateTimeFormat(undefined, {
            month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
          }).format(date);
        heading.append(time);
      }

      content.append(heading);
      if (item.detail && Object.keys(item.detail).length) {
        const disclosure = document.createElement('details');
        disclosure.className = 'event-details';
        const toggle = document.createElement('summary');
        toggle.textContent = 'View event details';
        const detail = document.createElement('pre');
        detail.textContent = JSON.stringify(item.detail, null, 2);
        disclosure.append(toggle, detail);
        content.append(disclosure);
      }

      entry.append(marker, content);
      events.append(entry);
    });
  } catch {
    if (activeThread !== thread) return;
    events.replaceChildren();
    showActivityMessage('Case activity could not be loaded.');
  } finally {
    if (activeThread === thread) events.setAttribute('aria-busy', 'false');
  }
}

function showActivityMessage(message) {
  const empty = document.createElement('p');
  empty.className = 'activity-empty';
  empty.textContent = message;
  events.append(empty);
}

function eventSummary(item) {
  const detail = item.detail && typeof item.detail === 'object' ? item.detail : {};
  const order = detail.order_id ? ` for ${detail.order_id}` : '';
  switch (item.kind) {
    case 'supervisor':
      return detail.intent ? `Request routed to ${detail.intent}${order}` : 'Request reviewed';
    case 'order_agent':
      return detail.found ? `Order details found${order}` : `Order lookup completed${order}`;
    case 'policy_agent':
      return `Policy search completed${detail.matches === undefined ? '' : ` - ${detail.matches} matches`}`;
    case 'approval_decision':
      return `${String(detail.decision || 'Refund').replaceAll('_', ' ')}${order}`;
    case 'answer_agent':
      return 'Assistant response prepared';
    case 'guardrail_blocked':
      return 'Request stopped by a safety check';
    case 'error':
      return 'A service error occurred';
    default:
      return String(item.kind || 'Case event').replaceAll('_', ' ');
  }
}

function render(result) {
  thread = result.thread_id;
  if (result.status === 'approval_required') {
    approvalOutcome.classList.add('hidden');
    approvalStatus.textContent = '';
    approval.setAttribute('aria-busy', 'false');
    approveButton.disabled = false;
    rejectButton.disabled = false;
    approveButton.textContent = 'Approve refund';
    rejectButton.textContent = 'Reject';
    document.querySelector('#approval-state').textContent = 'Pending';
    document.querySelector('#approval-order').textContent = result.approval.order_id;
    document.querySelector('#approval-amount').textContent = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(Number(result.approval.amount));
    document.querySelector('#approval-reason').textContent = result.approval.reason;
    approval.classList.remove('hidden');
    bubble('A human reviewer must approve this refund.', 'ai');
  } else {
    approval.classList.add('hidden');
    bubble(result.answer, 'ai');
  }
  refresh();
}

input.addEventListener('input', () => {
  send.disabled = requestPending || !input.value.trim();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (requestPending) return;

  const question = input.value.trim();
  if (!question) return;

  input.value = '';
  approvalOutcome.classList.add('hidden');
  bubble(question, 'user');
  setRequestPending(true);
  const pendingMessage = bubble('Sending your message...', 'ai pending', 'status');

  try {
    const result = await post('/api/chat', { question, thread_id: thread });
    pendingMessage.remove();
    setServiceStatus(serviceMode === 'checking' ? 'online' : serviceMode);
    render(result);
  } catch (error) {
    pendingMessage.remove();
    const message = error.status === 500
      ? "The assistant couldn't complete this request. Please try again later."
      : error.message;
    bubble(message, 'ai error-message', 'alert');
    if (error.status === 0 || error.status === 500) setServiceStatus('issue');
  } finally {
    setRequestPending(false);
    input.focus();
  }
});

async function decide(approved) {
  if (approveButton.disabled || rejectButton.disabled) return;
  approveButton.disabled = true;
  rejectButton.disabled = true;
  approval.setAttribute('aria-busy', 'true');
  approvalStatus.textContent = approved ? 'Submitting approval...' : 'Submitting rejection...';
  approveButton.textContent = approved ? 'Approving...' : 'Approve refund';
  rejectButton.textContent = approved ? 'Reject' : 'Rejecting...';

  try {
    const result = await post('/api/approve', { thread_id: thread, approved });
    setServiceStatus(serviceMode);
    approvalOutcome.textContent = 'Decision recorded. The assistant response below contains the result.';
    approvalOutcome.classList.remove('hidden');
    render(result);
    input.focus();
  } catch (error) {
    approvalStatus.textContent = error.status === 500 || error.status === 0
      ? 'Could not submit the decision. Please try again shortly.'
      : `Could not submit the decision. ${error.message}`;
    if (error.status === 500 || error.status === 0) setServiceStatus('issue');
    approveButton.disabled = false;
    rejectButton.disabled = false;
    approveButton.textContent = 'Approve refund';
    rejectButton.textContent = 'Reject';
  } finally {
    approval.setAttribute('aria-busy', 'false');
  }
}

approveButton.onclick = () => decide(true);
rejectButton.onclick = () => decide(false);
newCase.onclick = () => {
  thread = null;
  approval.classList.add('hidden');
  approvalOutcome.classList.add('hidden');
  chat.replaceChildren();
  events.replaceChildren();
  events.setAttribute('aria-busy', 'false');
  showActivityMessage('Activity will appear here when a case starts.');
  bubble('New case started. Ask about an order, policy, or refund.', 'ai');
  input.focus();
};

setRequestPending(false);
loadServiceStatus();
