import { describe, expect, it } from 'vitest';
import { DEFAULT_BIBLE_RULES, DEFAULT_PROMPT_TEMPLATES } from './index';

describe('biblia visual ejecutable', () => {
  it('incluye la regla obligatoria de uniforme escolar', () => {
    const rule = DEFAULT_BIBLE_RULES.find((entry) => entry.id === 'vis-uniform');
    expect(rule).toBeDefined();
    expect(rule?.scope).toBe('visual');
    expect(rule?.mandatory).toBe(true);
    expect(rule?.rule).toMatch(/short o falda short azul/i);
    expect(rule?.rule).toMatch(/blusa o playera azul o blanca/i);
    expect(rule?.rule).toMatch(/no se permiten otros colores/i);
  });

  it('mantiene ids únicos en reglas y plantillas', () => {
    const ruleIds = DEFAULT_BIBLE_RULES.map((rule) => rule.id);
    expect(new Set(ruleIds).size).toBe(ruleIds.length);
    const templateIds = DEFAULT_PROMPT_TEMPLATES.map((template) => template.id);
    expect(new Set(templateIds).size).toBe(templateIds.length);
  });

  it('la plantilla de personaje recuerda el uniforme escolar', () => {
    const template = DEFAULT_PROMPT_TEMPLATES.find((entry) => entry.id === 'visual-personaje');
    expect(template?.template).toMatch(/uniforme escolar/i);
    expect(template?.template).toMatch(/short o falda short azul/i);
  });
});
