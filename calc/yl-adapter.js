/*
 * Pokémon X & Y Legacy adapter for the vendored damage-calc engine — ours,
 * modelled on rp-adapter.js. Exposes window.YLCalc with the same API as
 * window.RPCalc (index.html picks one through calcApi()).
 *
 * Data: window.YL_DEX + window.YL_MOVES (yl-dex.js / yl-moves.js, generated
 * by tools/build_yl_data.py from the hack's own website export). Both must
 * be loaded before this file; index.html's loadCalcBundle() does that.
 *
 * Mechanics: vanilla X/Y (Gen 6 damage, crits and type chart) plus the hack's
 * ability changes in mechanics/romhacks/profiles/xy-legacy.js, selected by
 * TITLE "XY Legacy". Mega Launcher's extra moves are flagged `pulse` below.
 * Move flags/secondaries/targets come from the engine's vanilla move table;
 * type/power/accuracy/PP/category/priority from Legacy's data.
 */
(function () {
  'use strict';

  if (typeof calc === 'undefined' || !calc.calculate || !calc.Pokemon) {
    console.error('yl-adapter.js: calc engine not loaded before this script.');
    return;
  }
  if (typeof window.YL_DEX === 'undefined' || typeof window.YL_MOVES === 'undefined') {
    console.error('yl-adapter.js: yl-dex.js / yl-moves.js not loaded before this script.');
    return;
  }

  var DEX = window.YL_DEX, MOVES = window.YL_MOVES;
  var toID = calc.toID;

  function applyGameGlobals() {
    window.TITLE = 'XY Legacy';
    window.gameGen = 6;
    window.settings = window.settings || {};
    window.settings.damageGen = 6;
    window.settings.critGen = 6;
    window.settings.typeChart = 6;
    window.settings.type_chart = 6;
    window.settings.gameSwitchIn = 6;
    window.settings.switchIn = 6;
    window.settings.sourceType = 'full';
    window.settings.physSpecSplit = true;
    window.settings.challengeMode = false;
    window.typeChart = calc.TYPE_CHART[6];
    window.pokedex = window.pokedex || {};
    window.FIELD_EFFECTS = window.FIELD_EFFECTS || {};
    window.get_current_in = window.get_current_in || function () { return null; };
    window.calcingForSwitchIns = false;
    window.backup_moves = window.backup_moves || {};
    window.p1Name = window.p1Name || '';
    window.p2Name = window.p2Name || '';
  }

  var vanillaGen = {
    num: 8,
    moves: new calc.Moves(8),
    abilities: new calc.Abilities(8),
    items: new calc.Items(8),
    natures: new calc.Natures()
  };

  // ---- Species: every card, plus each form whose data differs ----
  var speciesById = {};
  var speciesNames = [];
  function abilityList(set) {
    var keys = Object.keys(set || {}).sort();
    var out = keys.map(function (k) { return set[k]; });
    return out.length ? out : ['No Ability'];
  }
  function addSpecies(name, base, raw, form) {
    var bs = (form && form.bs) || raw.bs;
    var id = toID(name);
    speciesById[id] = {
      kind: 'Species',
      id: id,
      name: name,
      baseSpecies: base,
      types: (form && form.types) || raw.types || ['Normal'],
      baseStats: { hp: bs.hp, atk: bs.at, def: bs.df, spa: bs.sa, spd: bs.sd, spe: bs.sp },
      abilities: abilityList((form && form.abilities) || raw.abilities),
      weightkg: raw.wt || 50,
      nfe: !form && !!(raw.evos && raw.evos.length)
    };
    speciesNames.push(name);
  }
  Object.keys(DEX.poks).forEach(function (name) {
    var raw = DEX.poks[name];
    addSpecies(name, name, raw, null);
    (raw.forms || []).forEach(function (f) {
      if (!f.bs && !f.types && !f.abilities) return;   // cosmetic: same as the base
      f.names.forEach(function (fn) { addSpecies(fn, name, raw, f); });
    });
  });
  speciesNames.sort(function (a, b) { return a.localeCompare(b); });

  // ---- Moves ----
  // Legacy's Mega Launcher also boosts these (ability-changes page).
  var EXTRA_PULSE = { spikecannon: 1, octazooka: 1, zapcannon: 1, hydrocannon: 1, flashcannon: 1 };
  var movesById = {};
  var moveNames = [];
  Object.keys(MOVES.moves).forEach(function (name) {
    var raw = MOVES.moves[name];
    var id = toID(name);
    var base = vanillaGen.moves.get(id) || (id === 'vicegrip' ? vanillaGen.moves.get('visegrip') : null);
    var flags = base ? Object.assign({}, base.flags) : {};
    if (EXTRA_PULSE[id]) flags.pulse = 1;
    movesById[id] = {
      kind: 'Move',
      id: id,
      name: name,
      type: raw.type,
      category: raw.category,
      basePower: raw.basePower || 0,
      accuracy: raw.acc ? raw.acc : true,
      priority: raw.priority || 0,
      pp: raw.pp,
      flags: flags,
      secondaries: base ? base.secondaries : undefined,
      secondary: base ? base.secondary : undefined,
      self: base ? base.self : undefined,
      target: (base && base.target) || 'normal',
      drain: base ? base.drain : undefined,
      recoil: base ? base.recoil : undefined,
      multihit: base ? base.multihit : undefined,
      willCrit: base ? base.willCrit : undefined,
      breaksProtect: base ? base.breaksProtect : undefined,
      ignoreImmunity: base ? base.ignoreImmunity : undefined,
      ignoreDefensive: base ? base.ignoreDefensive : undefined,
      overrideOffensiveStat: base ? base.overrideOffensiveStat : undefined,
      overrideDefensiveStat: base ? base.overrideDefensiveStat : undefined
    };
    moveNames.push(name);
  });
  moveNames.sort(function (a, b) { return a.localeCompare(b); });

  var itemNames = Array.from(vanillaGen.items)
    .map(function (i) { return i.name; })
    .sort(function (a, b) { return a.localeCompare(b); });

  var YLGen = {
    num: 6,
    species: { gen: 6, get: function (id) { return speciesById[id]; } },
    moves: { gen: 6, get: function (id) { return movesById[id]; } },
    abilities: vanillaGen.abilities,
    items: vanillaGen.items,
    natures: vanillaGen.natures,
    types: new calc.Types(6)
  };

  function getLearnsetMoveNames(speciesName) {
    var sp = speciesById[toID(speciesName)];
    if (!sp) return moveNames;
    var info = MOVES.learn[sp.baseSpecies] || {};
    var set = {};
    (info.learnset || []).forEach(function (pair) { set[pair[1]] = true; });
    (info.tms || []).concat(info.egg || [], (DEX.poks[sp.baseSpecies] || {}).tutors || []).forEach(function (n) { set[n] = true; });
    var names = Object.keys(set).filter(function (n) { return movesById[toID(n)]; });
    names.sort(function (a, b) { return a.localeCompare(b); });
    return names.length ? names : moveNames;
  }

  function buildPokemon(opts) {
    opts = opts || {};
    var pokemon = new calc.Pokemon(YLGen, opts.species, {
      level: opts.level || 50,
      nature: opts.nature || 'Serious',
      ivs: opts.ivs || { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: opts.evs || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      boosts: opts.boosts,
      ability: opts.ability,
      item: opts.item || '',
      gender: opts.gender
    });
    if (opts.statsOverride && opts.statsOverride.length === 6) {
      ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].forEach(function (key, i) {
        pokemon.rawStats[key] = opts.statsOverride[i];
        pokemon.stats[key] = opts.statsOverride[i];
      });
      pokemon.originalCurHP = pokemon.rawStats.hp;
      pokemon.preserveTransformedStatsOnClone = true;   // see rp-adapter.js
    }
    return pokemon;
  }

  function runCalculation(attackerOpts, defenderOpts, moveName, fieldOpts) {
    applyGameGlobals();
    fieldOpts = fieldOpts || {};
    try {
      var attacker = buildPokemon(attackerOpts);
      var defender = buildPokemon(defenderOpts);
      var move = new calc.Move(YLGen, moveName, {});
      attacker.moves = [move];
      var field = new calc.Field({
        gameType: fieldOpts.gameType || undefined,
        weather: fieldOpts.weather || undefined,
        terrain: fieldOpts.terrain || undefined,
        defenderSide: { isReflect: !!fieldOpts.isReflect, isLightScreen: !!fieldOpts.isLightScreen }
      });
      var result = calc.calculate(YLGen, attacker, defender, move, field);
      var range = null;
      try { range = result.range(); } catch (e) { /* status moves */ }
      var percent = null;
      if (range) {
        var maxHP = result.defender.maxHP();
        percent = [Math.round((range[0] / maxHP) * 1000) / 10, Math.round((range[1] / maxHP) * 1000) / 10];
      }
      var text = '';
      try { text = result.fullDesc(); } catch (e) { text = String(e.message || e); }
      var ko = null;
      try { ko = result.kochance(false); } catch (e) { /* n/a */ }
      return { ok: true, text: text, range: range, percent: percent, ko: ko, attacker: attacker, defender: defender, move: move };
    } catch (e) {
      return { ok: false, error: (e && e.message) || String(e) };
    }
  }

  function computeStats(opts) {
    applyGameGlobals();
    try {
      var p = buildPokemon(opts);
      return { ok: true, hp: p.rawStats.hp, atk: p.rawStats.atk, def: p.rawStats.def, spa: p.rawStats.spa, spd: p.rawStats.spd, spe: p.rawStats.spe };
    } catch (e) {
      return { ok: false, error: (e && e.message) || String(e) };
    }
  }

  window.YLCalc = {
    gen: YLGen,
    speciesNames: speciesNames,
    moveNames: moveNames,
    itemNames: itemNames,
    getSpecies: function (name) { return speciesById[toID(name)]; },
    getMove: function (name) { return movesById[toID(name)]; },
    getItem: function (name) { return vanillaGen.items.get(toID(name)); },
    getLearnsetMoveNames: getLearnsetMoveNames,
    calculate: runCalculation,
    computeStats: computeStats
  };
})();
