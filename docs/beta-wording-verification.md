# Beta wording verification

Verified with Playwright WebKit at iPad (820 × 1180) and phone (390 × 844) sizes using a temporary signed-in test family.

- Created a child through the actual onboarding form.
- Unlocked free Premium, returned home, and confirmed membership remained visible after reload in Settings.
- Checked the deletion request screen: clear manual deletion timing, contact email fallback, and account-active-until-confirmed notice. Did not delete a real account or verify an external email app.
- Used the testing selector to reach personal reflection, then completed the final step normally. Completion, home, and reloaded home all showed 5 coins. This verifies the final transition and saved balance, not a full-story walkthrough.
- Submitted beta feedback and saw the updated thank-you message.
- Opened Terms and Privacy successfully.
- Checked Premium on phone: no horizontal overflow; primary and secondary actions visible.
- All content routes have unique Story Pros titles, descriptions, social titles/descriptions, social type, and Twitter card metadata.

Wording changes:

- Completion and its speaker: “Thanks for practicing with us!” instead of claiming skill improvement from finishing.
- Feedback: “Your feedback helps us make Story Pros better.”
- Premium: free beta access replaces duplicate monthly pricing; button says “Unlock Premium for free”; “Not now” replaces the nonfunctional “Restore Purchase” link. Planned post-beta price is unchanged.
- Deletion: “Request account deletion,” with instructions if the email app does not open.
- Terms: clearer free-plan and planned post-beta price wording; removed nested parenthetical pricing text.

Remaining checks require a physical iPad: audible narration, microphone recording/playback, and external Mail handoff. Brain-break songs remain pending from the user. No account-deletion automation or paid checkout was introduced.