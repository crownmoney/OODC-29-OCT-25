# OODC change log

Code changes to the Out of Debt Calculator (https://oodc.net.au), newest first.

Changes to client records (HubSpot deals, OODC Uploads sheet rows, test uploads) are logged in the **Change Log** tab of the OODC Uploads Google Sheet, not here, so client names stay out of the code repository. Log every code change in both places.

## How to add an entry

Add one entry per change, at the top of the list, with:

- **When:** date and time in Sydney time (DD/MM/YYYY HH:MM AEDT/AEST). For code, the time it went live on oodc.net.au.
- **Requested by:** the person who asked for it (name and role).
- **Why:** the problem or reason, in a sentence.
- **Record:** "App (all users)" (client records go in the Change Log tab of the OODC Uploads sheet).
- **What changed:** what is different now, including HubSpot property names.
- **Done by / reference:** who made the change, and the git commit or upload log row.

Don't write client names, emails, phone numbers or financial details here. Never write passwords, API keys or other secrets here.

Earlier changes (before 18/12/2026) are in the git history only (`git log`).

---

## 30/12/2026

### 13:13 AEDT · Code · Upload goes to the open Pre-Credit deal by default
- **Requested by:** Technology team (Crown Money), after a report from Michael Koole (Sales)
- **Why:** With no deal chosen in "Fetch from HubSpot", uploads went to the newest open deal, often a sales deal, not the Pre-Credit deal that holds the PandaDoc fields.
- **Record:** App (all users)
- **What changed:** With no deal chosen, the upload now goes to the client's open Pre-Credit Pipeline deal first, then the newest open deal as before. When a client has more than one open deal, the rep is told which deal got the data and how to choose another.
- **Done by / reference:** Claude Code; commit 29e87ee

## 23/12/2026

### 12:09 AEDT · Code · Expenses Buffer: description removed
- **Requested by:** Technology team (Crown Money)
- **Why:** The description line under the heading wasn't wanted.
- **Record:** App (all users)
- **What changed:** The Expenses Buffer section shows only its heading, the "Not in Flex" tag, the amount lines and "+ Add Expenses Buffer".
- **Done by / reference:** Claude Code; commit 0c0c9b5

### 11:54 AEDT · Code · Buffer section renamed "Expenses Buffer"
- **Requested by:** Jessie Edge
- **Why:** The Income & Expenses buffer was being confused with the buffer added to the Crown loan on the Current Loan tab. They are two different things, and both stay.
- **Record:** App (all users)
- **What changed:** The section, its default line and its button are now called "Expenses Buffer". Saved lines called "Buffer" in that section are renamed when the calculator opens. The HubSpot note heading reads "Expenses Buffer (monthly, not in Flex)".
- **Done by / reference:** Claude Code; commit 344c6a8

### 11:35 AEDT · Code · Buffer amount sent to HubSpot
- **Requested by:** Technology team (Crown Money)
- **Why:** The buffer should be saved on the deal and shown in the HubSpot note.
- **Record:** App (all users)
- **What changed:** Buffer lines are added together as a monthly amount and sent to the new deal property oodc_buffer_monthly (instead of an Additional Expense field), and shown in the note. HubSpot refuses the field until the property "OODC Expenses Buffer (monthly)" (internal name oodc_buffer_monthly, Number) is created.
- **Done by / reference:** Claude Code; commit e6b990b

### 11:08 AEDT · Code · Buffer section added to Income & Expenses
- **Requested by:** Jessie Edge
- **Why:** Reps need a place for a monthly buffer at the bottom of expenses, in its own section.
- **Record:** App (all users)
- **What changed:** New "Buffer" section under Holidays, marked Not in Flex (confirmed by Jessie). It counts as a living expense and comes off the surplus.
- **Done by / reference:** Claude Code; commit da9bed3

## 22/12/2026

### 13:45 AEDT · Code · Number of kids under 18 compulsory before upload
- **Requested by:** Michael Koole (Sales)
- **Why:** The kids field was often left empty, so HubSpot got no value.
- **Record:** App (all users)
- **What changed:** The Summary tab has a required "Number of kids under 18" dropdown (0–10). Upload Record is blocked until it's answered. The value is written to kids and kids_under_18.
- **Done by / reference:** Claude Code; commit 9d56493

## 18/12/2026

### 20:05 AEDT · Code · Clearer warning when a HubSpot property doesn't exist
- **Requested by:** Technology team (Crown Money)
- **Why:** The upload warning showed a garbled reason for missing properties.
- **Record:** App (all users)
- **What changed:** Rejected fields now say "this property doesn't exist in HubSpot yet".
- **Done by / reference:** Claude Code; commit 33df720

### 20:04 AEDT · Code · Michael's OODC fields mapped; surplus moves to oodc_surplus_new
- **Requested by:** Michael Koole (Sales); Technology team (Crown Money) for the surplus move
- **Why:** Michael created new deal properties for OODC. HubSpot refused writes to oodc_surplus because it is a calculation property.
- **Record:** App (all users)
- **What changed:** Uploads now write monthly_net_income_oodc, backdated_monthly_expenses_no_mortgage, oodc_mortgage_repayment_monthly and oodc_loan_amount as plain numbers, left blank (not 0) when missing. The surplus goes to oodc_surplus_new; HubSpot refuses it until that property (Number) is created. HubSpot's own calculated fields are not written.
- **Done by / reference:** Claude Code; commit 5a8702d

### 16:38 AEDT · Code · Mortgage never counted as an expense; bank surplus includes debts
- **Requested by:** Technology team (Crown Money)
- **Why:** A "Mortgage" expense line was being counted twice, and the bank surplus ignored other debt repayments.
- **Record:** App (all users)
- **What changed:** Mortgage-like expense lines are left out of living expenses everywhere, and an Additional Expense field they came from is cleared. The bank surplus subtracts other debt repayments. Reps see a warning for these lines before uploading.
- **Done by / reference:** Claude Code; commit d09caae

### 09:30–13:54 AEDT · Code · Upload Record to CRM rebuilt
- **Requested by:** Technology team (Crown Money)
- **Why:** Retire the Zapier upload and write straight to HubSpot with every field mapped, with a record of each upload.
- **Record:** App (all users)
- **What changed:** Uploads write straight to HubSpot (Zapier retired), the mortgage is never counted in living expenses, every upload is saved as a row in the OODC Uploads Google Sheet (with a DD/MM/YYYY date column), "Check mapping" shows each field's direction, and empty investment properties are never counted.
- **Done by / reference:** Claude Code; commits aec560a, 8f0f49a, 4ce5bb6, 3c04e79, d55bc4d, f93c7c5, 30ea3b4, 30d780a, bc17be7
