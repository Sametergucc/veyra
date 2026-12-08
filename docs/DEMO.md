# Veyra · 90 saniyelik jüri demosu

| Süre | Eylem | Beklenen sonuç |
|---|---|---|
| 0–10 sn | Ana sayfada **Demo** düğmesine dokun. | Keşfet açılır. Yeni bir tarayıcıda sanal hesabın başlangıç bakiyesi 1.000 Sanal USDC. |
| 10–25 sn | **Yatırımcılar** filtresinde **Cüzdan işlemi · Alım** kartını bul. | Kart gerçek bir devnet gözlemidir. Arkasında sıradaki kart görünür. Piyasa kartı ve örnek arkadaş etkinliği ayrı içeriklerdir. |
| 25–40 sn | Sağa kaydır veya **İncele →** seç. | Kopyalama önizlemesi açılır. Kaynak işlemi ve yönü incele. Henüz bakiyeden düşülmez. |
| 40–60 sn | Tutar olarak **0.07** yaz, **Sanal işlemi önizle** seç. | CopyGuard sınıflandırması, varsa gerekçe, fiyat, ücret, kaynak ve teklif süresi görünür. Engelleyici bir uyarı varsa işlem durur. |
| 60–75 sn | Koşulları okuyup **Sanal işlemi onayla** seç. | Teklif yeniden alınır. Koşullar değişmişse yeni teklif için tekrar onay gerekir. Başarılı işlemde makbuz bağlantısı çıkar. |
| 75–90 sn | **Pozisyonu ve makbuzu gör** bağlantısını aç. Sayfayı yenile. | Yeni pozisyon, kaynak işlem ve makbuz görünür. Başka işlem yapılmamışsa nakit 999,93 Sanal USDC olur. |

Kopyalanabilir alım görünmüyorsa **Tahmin** filtresinden bir piyasa seç, **İncele → Piyasayı aç** yolunu izle ve sanal alım formunu kullan. Bu akış manuel sanal alımdır. RPC hatasında **Kaynakları yeniden dene** seç. Takipler ve sanal hesap kullanılan tarayıcı ve site adresinde saklanır.

# Planned judging walkthrough

## Phase 5 paper rehearsal

1. Select Paper in Settings and open Portfolio to check the 1,000 virtual USDC allocation.
2. In Markets select a Velocity market, open a simulated LONG or SHORT with independent collateral and leverage, and review the snapshot, assumed fee and CopyGuard. Confirm, then inspect reserved collateral in Portfolio.
3. Switch Portfolio to Cards. Swipe right for details and left for a close preview. Confirm the close to record realized PnL. Repeat for the other direction.
4. In PREDICT Markets buy an outcome after checking the size-specific quote. Open that position in Portfolio and sell a portion. Inspect weighted basis and the ledger.
5. In Discover select Following for the Phase 3 source wallet. Swipe right on its confirmed purchase and enter a paper amount. After confirming, inspect the local copy receipt and Dashboard.
6. Reload or restart while keeping the same profile and origin. Switch Portfolio modes to inspect each balance separately. Confirm the paper reset and verify the devnet record remains intact.

Run npm run smoke:paper for the live read-only quote checks. The optional Chrome rehearsal uses scripts/paper-browser.cjs with VEYRA_SMOKE_URL and VEYRA_PLAYWRIGHT. Set VEYRA_PAPER_PROFILE to a dedicated Chrome profile directory to verify an application restart, then rerun with VEYRA_TEST_RESTART=1 after restarting the application at the same origin.


## Phase 4 unsigned walkthrough

Open Discover and follow the source wallet from the Phase 3 demonstration. Select Following, inspect the recommendation reason and expand Market intelligence. Read both outcome interpretations, missing evidence and observation time. Swipe the purchase right, enter 0.07 mUSDC, and choose Preview and simulate. Expand Explain CopyGuard. Change the entry-disadvantage limit, then lower maximum copy amount to 0.01 mUSDC. Verify that the block names the amount limit and disables confirmation. Restore defaults while the quote is current, or simulate again after expiry. Choose Ask Veyra on the market and ask what information is missing. The chat carries the market title and source.

The optional scripts/intelligence-browser.cjs rehearsal uses Chrome and Playwright Core (set VEYRA_PLAYWRIGHT to an installed module path). It uses only the public demo addresses, requests unsigned simulation and never presses the execution button. Set VEYRA_SMOKE_URL to the running application.


## Phase 3 verified two-wallet rehearsal

Both wallets are builder-controlled. On December 7, 2026, wallet A bought 0.289148 YES for 0.10 mUSDC on devnet market `5rLRmseuxS1Y8KcDBbJR77ogjJhLWin9C7i36xye2Giy`. Wallet B signed an ownership challenge, followed A, selected Following in Discover and opened the copy preview with a mouse swipe. B entered 0.07 mUSDC, simulated a fresh quote, then confirmed a separate swap. The resulting portfolio showed 0.202326 YES, 999.93 mUSDC and 0.00848605 SOL. The fee-inclusive acquisition prices were 0.345844 and 0.345976 mUSDC/YES respectively. [Source swap](https://explorer.solana.com/tx/YbXasCzzAxMMoZm2SHh6JUtqGoUDnKCJFM5uK9uhjjrju98Ci6tmGbUPfrACUU5GeCE4uPtj7LCedXR9qPiNPUv?cluster=devnet) · [Copy swap](https://explorer.solana.com/tx/5PDqFha9ocXbxzsZQffRmQaCZihA7nBxNE2NRc3A1bjSqtryG3fmmMAwVRvXQVbMefXTVBjVgVDR6GDxWWs83V6r?cluster=devnet) · [Approved 0.01 SOL funding](https://explorer.solana.com/tx/2wM8c4K2jRTTdB3vMGRM3BdGyis8AND2MyVZHg8WyuTog4J2NDSuJg18JSkVpdwB6Abq5atoJKJWR3rsCT3cjGkt?cluster=devnet)

For a read-only demonstration open Social and inspect A (`E6fapf1EyLvYcDVUH1Fm94kDuxeBduf96VqY6AwwKZkg`) or B (`EjfFUTSG9RZJqdm6Q7zJTvy3sVBEUhbrTY89FzDFDvAm`). Select the devnet network in Settings. To rehearse a new copy use a separately funded devnet wallet, an active market and separate explicit confirmation. Historical receipts are visible in the signing browser profile and origin.

## Verified devnet trading path

Choose devnet in Settings. To rehearse an extension, select Solana devnet in the extension, connect in Settings and verify the public address in Markets. Alternatively choose the disposable burner. Fund the displayed address with test SOL and mUSDC, choose the outcome, buy or sell side and amount, then preview and simulate. Review minimum output, expiry, fee, rent and simulation slot. Confirm and approve the wallet prompt. Check the Explorer receipt and refresh Portfolio. Decline a separate extension prompt to test rejection.

Keep the same browser origin and profile to retain receipts. For an unknown confirmation, refresh Portfolio and check the signature before preparing another order. Claim a locally tracked resolved market only with a positive winning balance.

Run this rehearsal after the corresponding phases ship. Start with an active devnet market whose expiry leaves enough time for the demonstration.

1. Open Discover in paper mode. Inspect a sourced trader position, its age, the original entry and a current size-specific quote.
2. Open the manual copy preview. Change size and compare entry disadvantage, fee, minimum output and the source-grounded risk explanation. Demonstrate a blocked stale quote and refresh it.
3. Explicitly confirm a paper trade. Show the change from 1,000 virtual USDC, inspect the position and preview closing it. Confirm the close and reconcile realized PnL and fees.
4. Switch to Solana devnet. Connect a devnet wallet or opt into the burner. Check SOL and mUSDC balances and request faucet funds only if needed.
5. Discover a real PREDICT market, inspect its outcome rules, select YES or NO and confirm a fresh protected swap. Open the actual devnet receipt. Refresh the wallet and compare the pre/post token balances.
6. Preview selling the outcome. Demonstrate a claim only with a resolved market and a winning balance. Show perps in their verified mode and label paper examples throughout.

Record the market address, network, observation time and confirmed signature during rehearsal. Collect only observed activity for submission. If RPC or a wallet fails, show the actual error and label any separate paper walkthrough.
