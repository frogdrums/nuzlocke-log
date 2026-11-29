/* BB2 calc instance: bb2-adapter.js's factory over BB2_DEX / BB2_MOVES. */
(function () {
  if (!window.BB2CalcFactory || !window.BB2_DEX || !window.BB2_MOVES) { console.error('bb2-calc.js: factory or BB2 data not loaded.'); return; }
  window.BB2Calc = window.BB2CalcFactory(window.BB2_DEX, window.BB2_MOVES, 'Boundless Black 2');
})();
