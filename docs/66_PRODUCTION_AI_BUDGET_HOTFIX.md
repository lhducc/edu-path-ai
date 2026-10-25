# Production AI budget adjustment —24/10/2026

Owner explicitly authorized urgent production remediation and raising the total system AI ceiling from USD0.05 to USD2, preferably directly without deploying code. This supersedes the older USD0.05 production cap only; the local UI work remains unshipped.

## Cause and action

Production database and API environment both had a50000 microUSD ceiling. Spent was46693, reserved0, pausedfalse: only3307 microUSD remained. Requests reserve their estimated cost before calling the provider, so a request can be rejected while displayed spending is still below the ceiling. The current budget screen/API supports inspection/reconciliation/resume, not editing the ceiling.

At approximately15:04 Asia/Saigon, increased only `ai_budget.ceiling` and the private VPS `AI_BUDGET_MICRO_USD` to2000000. Retained spent/reserved/paused and all call history. Recorded an `AI_BUDGET_CEILING_INCREASED` audit attributed to the existing school administrator with owner authorization and old/new ceiling. Recreated only API with the same immutable image; no source deployment, migration, account reset or local QA promotion.

Fresh DB/uploads backup before mutation: private VPS `backups/edupath-20261024T080340Z-l93krX`. Backup completion, archive listing and checksums verified; no restoration rehearsal claimed for this runtime-only adjustment. Private pre-change env/budget/image receipt is under `maintenance-20261024/budget-2usd`. Preserve it for recovery; lowering the cap later must account for subsequent spend.

## Verification

- API healthy; image id unchanged, production still v0.2.0.
- Running environment and authenticated admin overview both report2000000 microUSD.
- Four actual `LEARNING_EXPLANATION` calls after adjustment reached `SETTLED` during verification. No extra paid probe was sent by the agent.
- Verification snapshot: spent52966 microUSD (USD0.052966), reserved0, pausedfalse. Spending may increase with normal student use; USD2 is the total ceiling including past spend, not an added USD2 allowance.
- Private receipt: ignored `data/hotfix-ai-budget-20261024/verification.json`. No secrets or student conversation content are included here.

The local noted-plan goal and remaining UI audit are separate work. The owner has not authorized deploying that uncommitted branch through this hotfix.
