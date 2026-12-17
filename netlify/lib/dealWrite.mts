import { HubSpotError, hs } from "./hubspot.mts";

// Deal properties Upload Record may write. Must match services/hubspotMap.ts;
// anything else sent by the browser is ignored (e.g. dealstage).
export const WRITABLE_DEAL_PROPS = new Set([
  "loan_holder__1_age", "loan_holder__2_age", "kids", "current_lender__sales_",
  "current_loan_balance", "current_interest_rate", "interest_rate_quoted", "loan_buffer_requested", "monthly_loan_repayments2", "repayment_frequency",
  "offset_account_balance", "security_1_value", "years_left_on_current_loan",
  "net_income__1", "net_income_1_frequency", "net_income__2", "net_income_2_frequency",
  "net_income_1_other", "net_income_1_other_frequency", "net_income_2_other", "net_income_2_other_frequency",
  "food", "food_frequency", "fun", "fuel", "fuel_frequency", "gas", "gas_frequency", "electricity", "electricity_frequency",
  "childcare", "childcare_frequency2", "kids_activities_netball", "kids_activities_netball_frequency",
  "phone", "phone_frequency", "internet", "internet_frequency", "rates", "rates_frequency", "water", "water_frequency",
  "boatjetskiother_rego", "boatjetskiother_rego_frequency", "other_maintenance", "other_maintenance_frequency",
  "kids_excursions", "kids_excursions_frequency", "rent", "rent_frequency", "debt_repay", "debt_repay_frequency",
  "additional_expense1", "additional_expense1_frequency", "additional_expense2", "additional_expense2_frequency",
  "additional_expense3", "additional_expense3_frequency", "gym", "gym_frequency", "subscriptions", "subscriptions_frequency",
  "pool_maint", "pool_maintenance_frequency", "private_schooleducation", "private_schooleducation_frequency",
  "medical2", "medical2_frequency", "home_costs",
  "health_insurance", "health_insurance_frequency2", "house_insurance", "house_insurance_frequency",
  "life_insurance", "life_insurance_frequency", "income_protection", "income_protection_frequency",
  "pet_insurance", "pet_insurance_frequency", "car_maintenance", "car_maintenance_frequency",
  "car_insurance", "car_insurance_frequency", "car_rego", "car_rego_frequency",
  "holidays", "holidays_frequency", "misc", "misc_frequency", "gifts", "gifts_frequency", "clothes", "clothes_frequency",
  "fun_frequency", "home_costs_frequency", "other_insurance",
  "additional_expense4", "additional_expense4_frequency", "additional_expense5", "additional_expense5_frequency",
  "additional_expense1_description", "additional_expense2_description", "additional_expense3_description", "additional_expense4_description", "additional_expense5_description",
  "additional_income_1", "additional_income_1_frequency", "additional_income_1_description",
  "additional_income_2", "additional_income_2_frequency", "additional_income_2_description",
  "oodc_latest_scenario_info", "oodc_additional_notes", "oodc_surplus",
  // Calculated results (were written by the Zapier "OODC Webhook" Zap)
  "monthly_net_income", "total_monthly_after_tax_income__current_", "total_monthly_after_tax_income__after_settlement_",
  "monthly_expenses__without_mortgage_", "total_monthly_expenses__current_", "total_monthly_expenses__after_settlement_",
  "total_monthly_repayments__current_", "monthly_repayments__text_", "total_monthly_repayments__after_settlement_",
  "net_surplus__current_", "net_surplus__after_settlement_", "weekly_spend_amount",
  "amount", "house_loan_amount__no_buffer__consolidation_etc_", "lvr", "total_of_other_debts", "debt_consolidation_total",
  "interest_left_to_pay__sales_", "total_interest_current_loan__text_",
  "current_loan_total_left__principal___interest_", "total_left_to_pay_current_loan__text_",
  "total_interest_payable_on_hop_loan", "total_interest_hop_loan__text_",
  "interest_saved_on_mortgage", "interest_saved__text_", "years_left_on_hop_loan", "years_saved_on_mortgage",
  "current_annual_debt_reduction", "current_annual_debt_reduction__text_",
  "expected_annual_debt_reduction_on_hop", "hop_annual_debt_reduction__text_",
  "interest_paid_yr_1__current_", "of_payments_spent_on_interest",
  "debt_free_person__1_age_current", "debt_free_person__1_age_hop", "debt_free_person__2_age_current", "debt_free_person__2_age_hop",
  "all_parties_in_attendance",
]);

/**
 * Writes the allowed properties to the deal. If HubSpot rejects some values
 * (e.g. a lender name that isn't one of the dropdown options), those are
 * dropped and the rest are written. Returns what was written and skipped.
 */
export const writeDealProperties = async (dealId: string, input: unknown) => {
  const props: Record<string, string> = {};
  const ignored: string[] = [];
  if (input && typeof input === "object") {
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (!WRITABLE_DEAL_PROPS.has(k)) { ignored.push(k); continue; }
      if (typeof v === "string" || typeof v === "number") props[k] = String(v).slice(0, 60_000);
    }
  }
  const skipped: { name: string; reason: string }[] = [];
  for (let attempt = 0; attempt < 4 && Object.keys(props).length; attempt++) {
    try {
      await hs(`/crm/v3/objects/deals/${dealId}`, { method: "PATCH", body: JSON.stringify({ properties: props }) });
      return { written: Object.keys(props), skipped, ignored };
    } catch (err) {
      if (!(err instanceof HubSpotError) || err.status !== 400) throw err;
      // HubSpot lists the bad properties in the message as ..."name":"<prop>"...
      const bad = [...err.raw.matchAll(/\\?"name\\?":\\?"([a-z0-9_]+)\\?"/g)].map(m => m[1]).filter(n => n in props);
      if (!bad.length) throw err;
      console.error("HubSpot rejected deal properties:", err.raw.slice(0, 2000));
      for (const n of bad) {
        // HubSpot's own reason for this property, e.g. READ_ONLY_VALUE for a calculation property.
        const unesc = err.raw.replace(/\\"/g, '"');
        const entry = unesc.match(new RegExp(`\\{[^{}]*"name":"${n}"[^{}]*\\}`))?.[0] ?? "";
        const code = entry.match(/"error":"([A-Z_]+)"/)?.[1] ?? "";
        const msg = entry.match(/"message":"([^"]{1,200})"/)?.[1] ?? "";
        const reason = code === "INVALID_OPTION" || /allowed options/i.test(entry) ? `"${props[n]}" isn't one of the dropdown options`
          : code === "READ_ONLY_VALUE" ? "read-only in HubSpot (a calculation property)"
          : msg || code || "HubSpot rejected the value";
        skipped.push({ name: n, reason });
        delete props[n];
      }
    }
  }
  return { written: [] as string[], skipped, ignored };
};
