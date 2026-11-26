"use strict";
exports.__esModule = true;

// Pokémon X & Y Legacy ability changes (pokemonlegacy.com "Ability Changes",
// read 2026-11-26). Ours, not vendored. Damage-relevant ones only:
// - Magma Armor: Water moves deal 25% to the holder.
// - Normalize: moves it converts get 1.3x (applied to base power, as Gen 7).
// - Mega Launcher's extra moves are flagged `pulse` by calc/yl-adapter.js.
// Illuminate (Keen Eye in battle), Tangled Feet (+1 all on confusion) and
// Weak Armor (-1 Def / +2 Spe) change stat stages, set by hand in the calc.
var helpers_1 = require("../helpers");

var xyLegacyProfile = (0, helpers_1.makeProfile)({
    id: "xy-legacy",
    gens: [6],
    titleMatchers: [{ equals: "XY Legacy" }],
    hooks: {
        moveBasePower: [
            function (ctx, basePower) {
                if (ctx.attacker.hasAbility("Normalize") && ctx.move.category !== "Status" && basePower > 0) {
                    ctx.desc.attackerAbility = ctx.attacker.ability;
                    return Math.max(1, Math.round(basePower * 5325 / 4096));
                }
            }
        ],
        finalMods: [
            function (ctx, mods) {
                if (ctx.defender.hasAbility("Magma Armor") && ctx.move.hasType("Water")) {
                    mods.push(1024);
                    ctx.desc.defenderAbility = ctx.defender.ability;
                    return mods;
                }
            }
        ]
    }
});
exports.xyLegacyProfile = xyLegacyProfile;
