/* BB2 Definitive Edition calc instance: the same factory over BB2DE_DEX / BB2DE_MOVES. */
(function () {
  if (!window.BB2CalcFactory || !window.BB2DE_DEX || !window.BB2DE_MOVES) { console.error('bb2de-calc.js: factory or BB2DE data not loaded.'); return; }
  window.BB2DECalc = window.BB2CalcFactory(window.BB2DE_DEX, window.BB2DE_MOVES, 'Boundless Black 2 Definitive Edition');
})();
