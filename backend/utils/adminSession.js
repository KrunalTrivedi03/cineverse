const ADMIN_IDLE_MS = 10 * 60 * 1000;

function adminActivityCutoff(now = Date.now()) {
  return new Date(now - ADMIN_IDLE_MS);
}

module.exports = { adminActivityCutoff };
