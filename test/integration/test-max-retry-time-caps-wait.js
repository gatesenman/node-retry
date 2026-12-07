var common = require('../common');
var assert = common.assert;
var RetryOperation = require(common.dir.lib + '/retry_operation');

(function testCapFromKnownElapsed() {
  var originalSetTimeout = global.setTimeout;
  var originalClearTimeout = global.clearTimeout;
  var timers = [];
  global.setTimeout = function (callback, delay) {
    var timer = { callback: callback, delay: delay };
    timers.push(timer);
    return timer;
  };
  global.clearTimeout = function () {};

  try {
    var op = new RetryOperation([100, 200, 400, 800], { maxRetryTime: 1000 });
    op.attempt(function () {});
    // Pretend we have already been running for 700ms when an attempt fails.
    op._operationStart = Date.now() - 700;
    // Next timeout would be 800ms; remaining time is ~300ms.
    op._timeouts = [800];
    assert.strictEqual(op.retry(new Error('fail')), true);
    assert.strictEqual(
      timers[timers.length - 1].delay,
      300,
      'expected wait capped to remaining 300ms, got ' + timers[timers.length - 1].delay
    );
  } finally {
    global.setTimeout = originalSetTimeout;
    global.clearTimeout = originalClearTimeout;
  }
})();

(function testNoScheduleWhenAlreadyPastLimit() {
  var originalSetTimeout = global.setTimeout;
  var timers = [];
  global.setTimeout = function (callback, delay) {
    timers.push({ delay: delay });
    return {};
  };

  try {
    var op = new RetryOperation([100], { maxRetryTime: 1000 });
    op.attempt(function () {});
    op._operationStart = Date.now() - 1000;
    assert.strictEqual(op.retry(new Error('fail')), false);
    assert.strictEqual(timers.length, 0);
  } finally {
    global.setTimeout = originalSetTimeout;
  }
})();

console.log('ok - maxRetryTime caps scheduled waits');
