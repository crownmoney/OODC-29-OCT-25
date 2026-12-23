// Deal properties Upload Record may write (the server ignores anything else).
// Must match services/hubspotMap.ts.
export const WRITABLE_DEAL_PROPS = new Set<string>([
  "loan_holder__1_age", "loan_holder__2_age", "kids", "kids_under_18", "current_lender__sales_",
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
  "oodc_latest_scenario_info", "oodc_additional_notes", "oodc_surplus_new", "oodc_buffer_monthly",
  // Calculated results (were written by the Zapier "OODC Webhook" Zap)
  "monthly_net_income", "monthly_net_income_oodc", "backdated_monthly_expenses_no_mortgage", "oodc_mortgage_repayment_monthly", "oodc_loan_amount",
  "total_monthly_after_tax_income__current_", "total_monthly_after_tax_income__after_settlement_",
  "monthly_expenses__without_mortgage_", "total_monthly_expenses__current_", "total_monthly_expenses__after_settlement_",
  "total_monthly_repayments__current_", "monthly_repayments__text_", "total_monthly_repayments__after_settlement_",
  "weekly_spend_amount",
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

// Deal properties read by "Fetch from HubSpot" (netlify/functions/hubspot-fetch.mts).
// Also used by Check mapping to show which fields go both ways. Plain data only:
// this file is imported by both the browser and the Netlify function.

export const DEAL_PROPS = [
  // People & household
  "client_first_names", "loan_holder__1_age", "loan_holder__2_age", "kids", "kids_under_18",
  // Current loan
  "current_lender__sales_", "bank_name", "current_loan_balance", "current_interest_rate", "interest_rate_quoted", "loan_buffer_requested",
  "monthly_loan_repayments2", "total_monthly_repayments__current_", "repayment_frequency",
  "offset_account_balance", "years_left_on_current_loan", "security_1_value", "total_security_property_values",
  // Income
  "net_income__1", "net_income__2", "net_income_1_frequency", "net_income_2_frequency",
  "net_income_1_other", "net_income_1_other_frequency", "net_income_2_other", "net_income_2_other_frequency", "total_monthly_after_tax_income__current_",
  "additional_income_1", "additional_income_1_frequency", "additional_income_1_description",
  "additional_income_2", "additional_income_2_frequency", "additional_income_2_description",
  // Expenses (amount + frequency)
  "food", "fun", "fuel",
  "childcare_amount", "childcare_frequency",
  "health_insurance_amount", "health_insurance_frequency",
  "home_insurance_amount", "home_insurance_frequency",
  "motor_vehicle_insurance_amount", "motor_vehicle_frequency",
  "car_running_costs", "car_cost_frequency",
  "mobile_phone", "phone___internet_frequency",
  "monthly_school", "education_cost_frequency",
  "medical", "medical_cost_frequency",
  "home_costs", "other_expenses_text",
  // Expense fields with a paired "<field>_frequency" dropdown
  ...["gas", "electricity", "car_insurance", "car_maintenance", "car_rego", "boatjetskiother_rego",
    "house_insurance", "income_protection", "life_insurance", "pet_insurance", "internet", "phone",
    "other_maintenance", "rates", "water", "gym", "subscriptions", "kids_activities_netball", "medical2", "private_schooleducation", "kids_excursions", "rent", "debt_repay", "additional_expense1", "additional_expense2", "additional_expense3", "additional_expense4", "additional_expense5",
    "holidays", "misc", "gifts", "clothes"].flatMap(p => [p, `${p}_frequency`]),
  ...[1, 2, 3, 4, 5].map(i => `additional_expense${i}_description`),
  "other_insurance", "pool_maint", "pool_maintenance_frequency", "childcare", "childcare_frequency2", "health_insurance", "health_insurance_frequency2",
  "food_frequency", "fun_frequency", "fuel_frequency", "home_costs_frequency",
  "total_monthly_expenses__current_", "monthly_expenses__without_mortgage_",
  // Other debts & savings (reference only)
  "total_of_other_debts", "debts_being_consolidated", "total_savings", "oodc_latest_scenario_info", "oodc_additional_notes", "oodc_surplus_new",
];

/** Fetched, but only shown "for reference" on Fetch (not put into the calculator). */
export const FETCH_REFERENCE_PROPS = new Set([
  "total_of_other_debts", "debts_being_consolidated", "total_savings", "other_expenses_text",
  "oodc_latest_scenario_info", "oodc_additional_notes", "total_monthly_expenses__current_", "oodc_surplus_new",
  "total_monthly_after_tax_income__current_", "monthly_expenses__without_mortgage_",
]);

/** Readable names for fields that are only read on Fetch (older fact-find fields). */
export const FETCH_ONLY_LABELS: Record<string, string> = {
  client_first_names: "Client first names", kids_under_18: "Kids under 18", bank_name: "Bank name",
  total_security_property_values: "Total security property values",
  childcare_amount: "Childcare (old field)", health_insurance_amount: "Health insurance (old field)",
  home_insurance_amount: "Home insurance (old field)", motor_vehicle_insurance_amount: "Car insurance (old field)",
  car_running_costs: "Car running costs (old field)", mobile_phone: "Mobile phone (old field)",
  monthly_school: "School (old field)", medical: "Medical (old field)",
  total_savings: "Savings", debts_being_consolidated: "Debts being consolidated", other_expenses_text: "Other expenses (notes)",
};
