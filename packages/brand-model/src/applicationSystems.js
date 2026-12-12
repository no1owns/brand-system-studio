// Phase 1A: rule inheritance/exception resolution for an ApplicationSystem.
// An ApplicationSystem inherits every one of its parent brand's rules by
// default; `ruleExceptions` names the (rare) ones it deviates from, with a
// required reason. This is a pure query over the two inputs — it does not
// mutate the rules or the system, and an exception on one system never
// touches any other system's own `ruleExceptions` array, so two systems
// sharing a parent brand cannot leak exceptions into each other.
export function effectiveRulesForSystem(rules, system) {
  const exceptionByRuleId = new Map(system.ruleExceptions.map(e => [e.ruleId, e]));
  return rules.map(rule => {
    const exception = exceptionByRuleId.get(rule.id);
    return exception
      ? { rule, excepted: true, reason: exception.reason }
      : { rule, excepted: false, reason: null };
  });
}
