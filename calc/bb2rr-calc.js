/* BB2 (Radical Red) calc instance: the same factory over BB2RR_DEX / BB2RR_MOVES. */
(function () {
  if (!window.BB2CalcFactory || !window.BB2RR_DEX || !window.BB2RR_MOVES) { console.error('bb2rr-calc.js: factory or BB2RR data not loaded.'); return; }
  window.BB2RRCalc = window.BB2CalcFactory(window.BB2RR_DEX, window.BB2RR_MOVES, 'Boundless Black 2 (Radical Red)');
})();
