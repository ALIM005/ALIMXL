ALIMXL
├─ app
│  ├─ about
│  │  └─ page.tsx
│  ├─ api
│  │  ├─ ai
│  │  │  ├─ chat
│  │  │  │  └─ route.ts
│  │  │  ├─ remove-background
│  │  │  │  └─ route.ts
│  │  │  └─ tts
│  │  │     └─ route.ts
│  │  ├─ auth
│  │  │  ├─ forgot-password
│  │  │  │  └─ route.ts
│  │  │  ├─ login
│  │  │  │  └─ route.ts
│  │  │  ├─ logout
│  │  │  │  └─ route.ts
│  │  │  ├─ me
│  │  │  │  └─ route.ts
│  │  │  ├─ register
│  │  │  │  └─ route.ts
│  │  │  └─ reset-password
│  │  │     └─ route.ts
│  │  ├─ cloud
│  │  │  └─ files
│  │  │     ├─ route.ts
│  │  │     └─ [id]
│  │  │        └─ route.ts
│  │  ├─ email
│  │  │  └─ drafts
│  │  │     └─ route.ts
│  │  ├─ license
│  │  │  ├─ activate
│  │  │  │  └─ route.ts
│  │  │  ├─ grant
│  │  │  │  └─ route.ts
│  │  │  ├─ sync
│  │  │  │  └─ route.ts
│  │  │  └─ trial
│  │  │     └─ route.ts
│  │  ├─ reviews
│  │  │  └─ route.ts
│  │  ├─ route.ts
│  │  ├─ share
│  │  │  ├─ email
│  │  │  │  └─ route.ts
│  │  │  ├─ route.ts
│  │  │  └─ [token]
│  │  │     └─ route.ts
│  │  ├─ stats
│  │  │  └─ route.ts
│  │  └─ track
│  │     └─ route.ts
│  ├─ business
│  │  ├─ accounting
│  │  │  ├─ accounting-shell.tsx
│  │  │  ├─ accounts
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ journal
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ ledger
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ statements
│  │  │  │  └─ page.tsx
│  │  │  ├─ transactions
│  │  │  │  └─ page.tsx
│  │  │  └─ trial-balance
│  │  │     └─ page.tsx
│  │  ├─ ai-tools
│  │  │  └─ page.tsx
│  │  ├─ assets
│  │  │  ├─ assets-shell.tsx
│  │  │  ├─ assignments
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ depreciation
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ maintenance
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  └─ register
│  │  │     └─ page.tsx
│  │  ├─ attendance
│  │  │  ├─ attendance-shell.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ monthly
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ register
│  │  │  │  └─ page.tsx
│  │  │  ├─ shifts
│  │  │  │  └─ page.tsx
│  │  │  └─ staff
│  │  │     └─ page.tsx
│  │  ├─ business-nav.tsx
│  │  ├─ communication
│  │  │  ├─ campaigns
│  │  │  │  └─ page.tsx
│  │  │  ├─ communication-shell.tsx
│  │  │  ├─ compose
│  │  │  │  └─ page.tsx
│  │  │  ├─ contacts
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ log
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ settings
│  │  │  │  └─ page.tsx
│  │  │  └─ templates
│  │  │     └─ page.tsx
│  │  ├─ crm
│  │  │  └─ page.tsx
│  │  ├─ ecommerce
│  │  │  ├─ customers
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ orders
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ products
│  │  │  │  └─ page.tsx
│  │  │  └─ shop-shell.tsx
│  │  ├─ hr
│  │  │  ├─ attendance
│  │  │  │  └─ page.tsx
│  │  │  ├─ contracts
│  │  │  │  └─ page.tsx
│  │  │  ├─ disciplinary-actions
│  │  │  │  └─ page.tsx
│  │  │  ├─ employee-profile
│  │  │  │  └─ page.tsx
│  │  │  ├─ employees
│  │  │  │  └─ page.tsx
│  │  │  ├─ hr-shell.tsx
│  │  │  ├─ id-card-generator
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ leave-management
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ performance
│  │  │  │  └─ page.tsx
│  │  │  ├─ promotions
│  │  │  │  └─ page.tsx
│  │  │  └─ scanner
│  │  │     └─ page.tsx
│  │  ├─ inventory
│  │  │  ├─ delivery-tracking
│  │  │  │  └─ page.tsx
│  │  │  ├─ inventory-shell.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live-stock-tracking
│  │  │  │  └─ page.tsx
│  │  │  ├─ logistics
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ purchase-orders
│  │  │  │  └─ page.tsx
│  │  │  ├─ qr-barcode-scanner
│  │  │  │  └─ page.tsx
│  │  │  ├─ stock
│  │  │  │  └─ page.tsx
│  │  │  ├─ suppliers
│  │  │  │  └─ page.tsx
│  │  │  └─ warehouse
│  │  │     └─ page.tsx
│  │  ├─ layout.tsx
│  │  ├─ logistics
│  │  │  ├─ data.ts
│  │  │  ├─ deliveries
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ logistics-shell.tsx
│  │  │  ├─ movements
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ scanner
│  │  │  │  └─ page.tsx
│  │  │  ├─ stock
│  │  │  │  └─ page.tsx
│  │  │  └─ warehouses
│  │  │     └─ page.tsx
│  │  ├─ mfs
│  │  │  ├─ commission
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ mfs-shell.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ reconcile
│  │  │  │  └─ page.tsx
│  │  │  ├─ settings
│  │  │  │  └─ page.tsx
│  │  │  ├─ transactions
│  │  │  │  └─ page.tsx
│  │  │  └─ wallets
│  │  │     └─ page.tsx
│  │  ├─ page.tsx
│  │  ├─ payroll
│  │  │  ├─ advances
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ payroll-shell.tsx
│  │  │  ├─ profiles
│  │  │  │  └─ page.tsx
│  │  │  ├─ runs
│  │  │  │  └─ page.tsx
│  │  │  └─ settings
│  │  │     └─ page.tsx
│  │  ├─ pharmacy
│  │  │  └─ page.tsx
│  │  ├─ production
│  │  │  ├─ bom
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ materials
│  │  │  │  └─ page.tsx
│  │  │  ├─ oee
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ production-shell.tsx
│  │  │  ├─ ui.tsx
│  │  │  └─ work-orders
│  │  │     └─ page.tsx
│  │  ├─ projects
│  │  │  ├─ board
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ list
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ projects-shell.tsx
│  │  │  ├─ time
│  │  │  │  └─ page.tsx
│  │  │  └─ timeline
│  │  │     └─ page.tsx
│  │  ├─ purchase
│  │  │  ├─ aging
│  │  │  │  └─ page.tsx
│  │  │  ├─ bills
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ orders
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ purchase-shell.tsx
│  │  │  └─ suppliers
│  │  │     └─ page.tsx
│  │  ├─ reports
│  │  │  ├─ layout.tsx
│  │  │  ├─ lib.ts
│  │  │  ├─ page.tsx
│  │  │  ├─ production
│  │  │  │  └─ page.tsx
│  │  │  ├─ report-bar.tsx
│  │  │  ├─ reports-shell.tsx
│  │  │  ├─ sales
│  │  │  │  └─ page.tsx
│  │  │  └─ stock
│  │  │     └─ page.tsx
│  │  ├─ salary-sheet
│  │  │  └─ page.tsx
│  │  ├─ sales
│  │  │  ├─ aging
│  │  │  │  └─ page.tsx
│  │  │  ├─ customers
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ doc-editor.tsx
│  │  │  ├─ doc-view.tsx
│  │  │  ├─ invoices
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ quotations
│  │  │  │  └─ page.tsx
│  │  │  ├─ sales-shell.tsx
│  │  │  └─ settings-modal.tsx
│  │  ├─ security
│  │  │  ├─ audit
│  │  │  │  └─ page.tsx
│  │  │  ├─ backup
│  │  │  │  └─ page.tsx
│  │  │  ├─ checklist
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ lib.ts
│  │  │  ├─ page.tsx
│  │  │  ├─ roles
│  │  │  │  └─ page.tsx
│  │  │  └─ security-shell.tsx
│  │  ├─ settings
│  │  │  ├─ backup
│  │  │  │  └─ page.tsx
│  │  │  ├─ branches
│  │  │  │  └─ page.tsx
│  │  │  ├─ company
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ settings-shell.tsx
│  │  │  ├─ tax
│  │  │  │  └─ page.tsx
│  │  │  └─ users
│  │  │     └─ page.tsx
│  │  ├─ support
│  │  │  ├─ activity-logs
│  │  │  │  └─ page.tsx
│  │  │  ├─ activity.ts
│  │  │  ├─ contact
│  │  │  │  └─ page.tsx
│  │  │  ├─ help-center
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ notifications
│  │  │  │  └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  └─ support-shell.tsx
│  │  ├─ time-sheet
│  │  │  ├─ approvals
│  │  │  │  └─ page.tsx
│  │  │  ├─ data.ts
│  │  │  ├─ entry
│  │  │  │  └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ reports
│  │  │  │  └─ page.tsx
│  │  │  ├─ settings
│  │  │  │  └─ page.tsx
│  │  │  └─ time-sheet-shell.tsx
│  │  ├─ zakat
│  │  │  └─ page.tsx
│  │  └─ [slug]
│  │     └─ page.tsx
│  ├─ business-cards
│  │  └─ page.tsx
│  ├─ creative
│  │  └─ page.tsx
│  ├─ database
│  │  └─ page.tsx
│  ├─ draw
│  │  └─ page.tsx
│  ├─ dynamic-arrays
│  │  └─ page.tsx
│  ├─ favicon.ico
│  ├─ formula
│  │  └─ page.tsx
│  ├─ globals.css
│  ├─ html
│  │  └─ page.tsx
│  ├─ ielts
│  │  └─ page.tsx
│  ├─ labels
│  │  └─ page.tsx
│  ├─ layout.tsx
│  ├─ login
│  │  └─ page.tsx
│  ├─ manifest.ts
│  ├─ master
│  │  └─ page.tsx
│  ├─ page.tsx
│  ├─ photo-studio
│  │  └─ page.tsx
│  ├─ present
│  │  └─ page.tsx
│  ├─ robots.ts
│  ├─ s
│  │  └─ [token]
│  │     └─ page.tsx
│  ├─ settings
│  │  └─ page.tsx
│  ├─ sitemap.ts
│  ├─ write
│  │  └─ page.tsx
│  └─ xml-form
│     └─ page.tsx
├─ components
│  ├─ AccountMenu.tsx
│  ├─ AiAssistant.tsx
│  ├─ AiVoiceOrb.tsx
│  ├─ AlimxlHome.tsx
│  ├─ AppHeader.tsx
│  ├─ BusinessHub.tsx
│  ├─ creative-css.ts
│  ├─ CreativeApp.tsx
│  ├─ CreativeEditor.tsx
│  ├─ CreativeNewDialog.tsx
│  ├─ CreativeRulers.tsx
│  ├─ DocumentTypeParts.tsx
│  ├─ draw-css.ts
│  ├─ DrawApp.tsx
│  ├─ DrawEditor.tsx
│  ├─ DrawingPicker.tsx
│  ├─ EnglishChat.tsx
│  ├─ MyFiles.tsx
│  ├─ NewDocumentMenu.tsx
│  ├─ OfflineSetup.tsx
│  ├─ PdfTableImport.tsx
│  ├─ PresentApp.tsx
│  ├─ PresentEditor.tsx
│  ├─ PresentMasterView.tsx
│  ├─ print
│  │  ├─ LivePrintPreview.tsx
│  │  ├─ PageSetupDialog.tsx
│  │  ├─ print-output.tsx
│  │  ├─ PrintBreakEditor.tsx
│  │  ├─ PrintDialog.tsx
│  │  ├─ PrintHeaderFooter.tsx
│  │  ├─ PrintLanguageSetting.tsx
│  │  ├─ PrintPreviewModal.tsx
│  │  └─ usePrintI18n.ts
│  ├─ ProBadge.tsx
│  ├─ ProGate.tsx
│  ├─ ProLicenseSection.tsx
│  ├─ RecoveryDrafts.tsx
│  ├─ SettingsProvider.tsx
│  ├─ SharedWorkbookView.tsx
│  ├─ SiteStats.tsx
│  ├─ SiteTracker.tsx
│  ├─ UpgradeDialog.tsx
│  ├─ VoiceButton.tsx
│  ├─ WelcomeGate.tsx
│  ├─ WelcomeScreen.tsx
│  └─ WriteEditor.tsx
├─ docs
│  ├─ CHANGELOG.md
│  ├─ CREATIVE-ARCHITECTURE.md
│  ├─ CREATIVE-ROADMAP.md
│  ├─ DRAW-APP.md
│  ├─ DRAW-ENGINE.md
│  ├─ FUNCTIONS.json
│  ├─ FUNCTIONS.md
│  ├─ manual-production-checklist.csv
│  ├─ manual-test-log.csv
│  ├─ MODULES.md
│  ├─ PRODUCTION-READINESS.md
│  ├─ results
│  │  ├─ 2-function-coverage.csv
│  │  ├─ 3-menu-actions.csv
│  │  ├─ 4-test-raw.txt
│  │  ├─ 4-test-run.txt
│  │  ├─ 4-tests.csv
│  │  ├─ ALIMXL-result-sheet.xlsx
│  │  ├─ production-gates.csv
│  │  └─ production-gates.xlsx
│  └─ STATUS.md
├─ eslint.config.mjs
├─ lib
│  ├─ ai
│  │  ├─ english-prompt.ts
│  │  ├─ feature-notes.txt
│  │  ├─ salary-from-timesheet.ts
│  │  └─ software-map.ts
│  ├─ app-brand.ts
│  ├─ app-settings.ts
│  ├─ auth-db.ts
│  ├─ auth-session.ts
│  ├─ batch1-functions.mjs
│  ├─ big-cells.mjs
│  ├─ bn-shaping.ts
│  ├─ built-in-templates.ts
│  ├─ business-modules.ts
│  ├─ chart-geometry.d.mts
│  ├─ chart-geometry.mjs
│  ├─ cloud-access.ts
│  ├─ cloud-codec.d.mts
│  ├─ cloud-codec.mjs
│  ├─ cloud-limits.d.mts
│  ├─ cloud-limits.mjs
│  ├─ copy-cells.ts
│  ├─ copy-pdf-assets.mjs
│  ├─ creative
│  │  ├─ core
│  │  │  ├─ color.mjs
│  │  │  ├─ features.mjs
│  │  │  ├─ matrix.mjs
│  │  │  └─ units.mjs
│  │  ├─ creative-model.mjs
│  │  ├─ creative-ops.mjs
│  │  ├─ creative-path.mjs
│  │  ├─ creative-pdf.mjs
│  │  ├─ creative-snap.mjs
│  │  ├─ creative-svg.mjs
│  │  ├─ creative-templates.mjs
│  │  ├─ creative-view.mjs
│  │  ├─ i18n
│  │  │  └─ strings.mjs
│  │  ├─ io
│  │  │  └─ exporters.mjs
│  │  └─ ui
│  │     ├─ commands-spec.mjs
│  │     ├─ menus.mjs
│  │     ├─ panels.mjs
│  │     ├─ shortcuts.mjs
│  │     └─ tool-registry.mjs
│  ├─ csv-chunked.mjs
│  ├─ currency.ts
│  ├─ date-time-engine.ts
│  ├─ db-table.d.mts
│  ├─ db-table.mjs
│  ├─ device-files.ts
│  ├─ direct-pdf.ts
│  ├─ document-types.d.mts
│  ├─ document-types.mjs
│  ├─ draw-embed.d.mts
│  ├─ draw-embed.mjs
│  ├─ draw-group.d.mts
│  ├─ draw-group.mjs
│  ├─ draw-model.d.mts
│  ├─ draw-model.mjs
│  ├─ draw-ops.d.mts
│  ├─ draw-ops.mjs
│  ├─ draw-raster.ts
│  ├─ draw-store.ts
│  ├─ draw-svg.d.mts
│  ├─ draw-svg.mjs
│  ├─ draw-tools.d.mts
│  ├─ draw-tools.mjs
│  ├─ email
│  │  ├─ schema.ts
│  │  └─ types.ts
│  ├─ extra-functions-3.mjs
│  ├─ extra-functions.mjs
│  ├─ formula-advanced-1.mjs
│  ├─ formula-advanced-10.mjs
│  ├─ formula-advanced-11.mjs
│  ├─ formula-advanced-12.mjs
│  ├─ formula-advanced-13.mjs
│  ├─ formula-advanced-14.mjs
│  ├─ formula-advanced-2.mjs
│  ├─ formula-advanced-3.mjs
│  ├─ formula-advanced-4.mjs
│  ├─ formula-advanced-5.mjs
│  ├─ formula-advanced-6.mjs
│  ├─ formula-advanced-7.mjs
│  ├─ formula-advanced-8.mjs
│  ├─ formula-advanced-9.mjs
│  ├─ formula-advanced-registry.mjs
│  ├─ formula-core.mjs
│  ├─ formula-lambda-core.mjs
│  ├─ formula-lambda-spill.mjs
│  ├─ formula-parse.d.mts
│  ├─ formula-parse.mjs
│  ├─ help-content.ts
│  ├─ html-doc.mjs
│  ├─ labels-engine.d.mts
│  ├─ labels-engine.mjs
│  ├─ labels-pdf.ts
│  ├─ license-core.d.mts
│  ├─ license-core.mjs
│  ├─ license-grants.d.mts
│  ├─ license-grants.mjs
│  ├─ license-issue.d.mts
│  ├─ license-issue.mjs
│  ├─ license-public-key.ts
│  ├─ license-sync.ts
│  ├─ license.ts
│  ├─ local-workbooks.ts
│  ├─ master-doc.d.mts
│  ├─ master-doc.mjs
│  ├─ missing-features.d.mts
│  ├─ missing-features.mjs
│  ├─ plans.ts
│  ├─ present-arrange.d.mts
│  ├─ present-arrange.mjs
│  ├─ present-colors.d.mts
│  ├─ present-colors.mjs
│  ├─ present-dock.d.mts
│  ├─ present-dock.mjs
│  ├─ present-export-plan.d.mts
│  ├─ present-export-plan.mjs
│  ├─ present-export.ts
│  ├─ present-frames.d.mts
│  ├─ present-frames.mjs
│  ├─ present-fx.d.mts
│  ├─ present-fx.mjs
│  ├─ present-gallery.d.mts
│  ├─ present-gallery.mjs
│  ├─ present-image.ts
│  ├─ present-layouts.d.mts
│  ├─ present-layouts.mjs
│  ├─ present-master-apply.d.mts
│  ├─ present-master-apply.mjs
│  ├─ present-master-view.d.mts
│  ├─ present-master-view.mjs
│  ├─ present-masters.d.mts
│  ├─ present-masters.mjs
│  ├─ present-model.d.mts
│  ├─ present-model.mjs
│  ├─ present-navigator.d.mts
│  ├─ present-navigator.mjs
│  ├─ present-properties.d.mts
│  ├─ present-properties.mjs
│  ├─ present-shapes.d.mts
│  ├─ present-shapes.mjs
│  ├─ present-showcase.d.mts
│  ├─ present-showcase.mjs
│  ├─ present-slide-bg.d.mts
│  ├─ present-slide-bg.mjs
│  ├─ present-sound.d.mts
│  ├─ present-sound.mjs
│  ├─ present-store.ts
│  ├─ present-style-presets.d.mts
│  ├─ present-style-presets.mjs
│  ├─ present-style.d.mts
│  ├─ present-style.mjs
│  ├─ present-text-extra.d.mts
│  ├─ present-text-extra.mjs
│  ├─ present-transition-xml.d.mts
│  ├─ present-transition-xml.mjs
│  ├─ present-transitions.d.mts
│  ├─ present-transitions.mjs
│  ├─ print-borders.ts
│  ├─ print-frame.ts
│  ├─ print-i18n.ts
│  ├─ print-layout.ts
│  ├─ print-pages.ts
│  ├─ print-preparation-async.ts
│  ├─ print-preparation.ts
│  ├─ print-render.ts
│  ├─ print-text-measure.ts
│  ├─ recovery-policy.d.mts
│  ├─ recovery-policy.mjs
│  ├─ recovery-store.ts
│  ├─ remove-duplicates.d.mts
│  ├─ remove-duplicates.mjs
│  ├─ safe-id.ts
│  ├─ share-mail.d.mts
│  ├─ share-mail.mjs
│  ├─ share-snapshot.d.mts
│  ├─ share-snapshot.mjs
│  ├─ spill-dependency.mjs
│  ├─ spill-engine.mjs
│  ├─ spill-functions.mjs
│  ├─ stamp-sw-release.mjs
│  ├─ stats-i18n.ts
│  ├─ unsaved-prompt.ts
│  ├─ use-license.ts
│  ├─ use-plan.ts
│  ├─ use-session.ts
│  ├─ workbook-backup.d.mts
│  ├─ workbook-backup.mjs
│  ├─ workbook-integrity.d.mts
│  ├─ workbook-integrity.mjs
│  ├─ write-docx.ts
│  ├─ xlsx-conditional-formatting.mjs
│  ├─ xlsx-data-validation.mjs
│  ├─ xlsx-format-io.mjs
│  ├─ xlsx-named-ranges.mjs
│  ├─ xml-form.d.mts
│  └─ xml-form.mjs
├─ mammoth-browser.d.ts
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ public
│  ├─ fonts
│  │  ├─ noto-bn-400.ttf
│  │  ├─ noto-bn-700.ttf
│  │  ├─ noto-lat-400.ttf
│  │  └─ noto-lat-700.ttf
│  ├─ google4b74fcc4f8d22dbf.html
│  ├─ hb
│  │  ├─ harfbuzz.js
│  │  ├─ harfbuzz.wasm
│  │  └─ index.mjs
│  ├─ icons
│  │  ├─ banner.png
│  │  ├─ icon-192.png
│  │  ├─ icon-512.png
│  │  └─ icon-maskable-512.png
│  ├─ llms.txt
│  ├─ pdf-import
│  │  ├─ asset-manifest.json
│  │  ├─ cmaps
│  │  │  ├─ 78-EUC-H.bcmap
│  │  │  ├─ 78-EUC-V.bcmap
│  │  │  ├─ 78-H.bcmap
│  │  │  ├─ 78-RKSJ-H.bcmap
│  │  │  ├─ 78-RKSJ-V.bcmap
│  │  │  ├─ 78-V.bcmap
│  │  │  ├─ 78ms-RKSJ-H.bcmap
│  │  │  ├─ 78ms-RKSJ-V.bcmap
│  │  │  ├─ 83pv-RKSJ-H.bcmap
│  │  │  ├─ 90ms-RKSJ-H.bcmap
│  │  │  ├─ 90ms-RKSJ-V.bcmap
│  │  │  ├─ 90msp-RKSJ-H.bcmap
│  │  │  ├─ 90msp-RKSJ-V.bcmap
│  │  │  ├─ 90pv-RKSJ-H.bcmap
│  │  │  ├─ 90pv-RKSJ-V.bcmap
│  │  │  ├─ Add-H.bcmap
│  │  │  ├─ Add-RKSJ-H.bcmap
│  │  │  ├─ Add-RKSJ-V.bcmap
│  │  │  ├─ Add-V.bcmap
│  │  │  ├─ Adobe-CNS1-0.bcmap
│  │  │  ├─ Adobe-CNS1-1.bcmap
│  │  │  ├─ Adobe-CNS1-2.bcmap
│  │  │  ├─ Adobe-CNS1-3.bcmap
│  │  │  ├─ Adobe-CNS1-4.bcmap
│  │  │  ├─ Adobe-CNS1-5.bcmap
│  │  │  ├─ Adobe-CNS1-6.bcmap
│  │  │  ├─ Adobe-CNS1-UCS2.bcmap
│  │  │  ├─ Adobe-GB1-0.bcmap
│  │  │  ├─ Adobe-GB1-1.bcmap
│  │  │  ├─ Adobe-GB1-2.bcmap
│  │  │  ├─ Adobe-GB1-3.bcmap
│  │  │  ├─ Adobe-GB1-4.bcmap
│  │  │  ├─ Adobe-GB1-5.bcmap
│  │  │  ├─ Adobe-GB1-UCS2.bcmap
│  │  │  ├─ Adobe-Japan1-0.bcmap
│  │  │  ├─ Adobe-Japan1-1.bcmap
│  │  │  ├─ Adobe-Japan1-2.bcmap
│  │  │  ├─ Adobe-Japan1-3.bcmap
│  │  │  ├─ Adobe-Japan1-4.bcmap
│  │  │  ├─ Adobe-Japan1-5.bcmap
│  │  │  ├─ Adobe-Japan1-6.bcmap
│  │  │  ├─ Adobe-Japan1-UCS2.bcmap
│  │  │  ├─ Adobe-Korea1-0.bcmap
│  │  │  ├─ Adobe-Korea1-1.bcmap
│  │  │  ├─ Adobe-Korea1-2.bcmap
│  │  │  ├─ Adobe-Korea1-UCS2.bcmap
│  │  │  ├─ B5-H.bcmap
│  │  │  ├─ B5-V.bcmap
│  │  │  ├─ B5pc-H.bcmap
│  │  │  ├─ B5pc-V.bcmap
│  │  │  ├─ CNS-EUC-H.bcmap
│  │  │  ├─ CNS-EUC-V.bcmap
│  │  │  ├─ CNS1-H.bcmap
│  │  │  ├─ CNS1-V.bcmap
│  │  │  ├─ CNS2-H.bcmap
│  │  │  ├─ CNS2-V.bcmap
│  │  │  ├─ ETen-B5-H.bcmap
│  │  │  ├─ ETen-B5-V.bcmap
│  │  │  ├─ ETenms-B5-H.bcmap
│  │  │  ├─ ETenms-B5-V.bcmap
│  │  │  ├─ ETHK-B5-H.bcmap
│  │  │  ├─ ETHK-B5-V.bcmap
│  │  │  ├─ EUC-H.bcmap
│  │  │  ├─ EUC-V.bcmap
│  │  │  ├─ Ext-H.bcmap
│  │  │  ├─ Ext-RKSJ-H.bcmap
│  │  │  ├─ Ext-RKSJ-V.bcmap
│  │  │  ├─ Ext-V.bcmap
│  │  │  ├─ GB-EUC-H.bcmap
│  │  │  ├─ GB-EUC-V.bcmap
│  │  │  ├─ GB-H.bcmap
│  │  │  ├─ GB-V.bcmap
│  │  │  ├─ GBK-EUC-H.bcmap
│  │  │  ├─ GBK-EUC-V.bcmap
│  │  │  ├─ GBK2K-H.bcmap
│  │  │  ├─ GBK2K-V.bcmap
│  │  │  ├─ GBKp-EUC-H.bcmap
│  │  │  ├─ GBKp-EUC-V.bcmap
│  │  │  ├─ GBpc-EUC-H.bcmap
│  │  │  ├─ GBpc-EUC-V.bcmap
│  │  │  ├─ GBT-EUC-H.bcmap
│  │  │  ├─ GBT-EUC-V.bcmap
│  │  │  ├─ GBT-H.bcmap
│  │  │  ├─ GBT-V.bcmap
│  │  │  ├─ GBTpc-EUC-H.bcmap
│  │  │  ├─ GBTpc-EUC-V.bcmap
│  │  │  ├─ H.bcmap
│  │  │  ├─ Hankaku.bcmap
│  │  │  ├─ Hiragana.bcmap
│  │  │  ├─ HKdla-B5-H.bcmap
│  │  │  ├─ HKdla-B5-V.bcmap
│  │  │  ├─ HKdlb-B5-H.bcmap
│  │  │  ├─ HKdlb-B5-V.bcmap
│  │  │  ├─ HKgccs-B5-H.bcmap
│  │  │  ├─ HKgccs-B5-V.bcmap
│  │  │  ├─ HKm314-B5-H.bcmap
│  │  │  ├─ HKm314-B5-V.bcmap
│  │  │  ├─ HKm471-B5-H.bcmap
│  │  │  ├─ HKm471-B5-V.bcmap
│  │  │  ├─ HKscs-B5-H.bcmap
│  │  │  ├─ HKscs-B5-V.bcmap
│  │  │  ├─ Katakana.bcmap
│  │  │  ├─ KSC-EUC-H.bcmap
│  │  │  ├─ KSC-EUC-V.bcmap
│  │  │  ├─ KSC-H.bcmap
│  │  │  ├─ KSC-Johab-H.bcmap
│  │  │  ├─ KSC-Johab-V.bcmap
│  │  │  ├─ KSC-V.bcmap
│  │  │  ├─ KSCms-UHC-H.bcmap
│  │  │  ├─ KSCms-UHC-HW-H.bcmap
│  │  │  ├─ KSCms-UHC-HW-V.bcmap
│  │  │  ├─ KSCms-UHC-V.bcmap
│  │  │  ├─ KSCpc-EUC-H.bcmap
│  │  │  ├─ KSCpc-EUC-V.bcmap
│  │  │  ├─ LICENSE
│  │  │  ├─ NWP-H.bcmap
│  │  │  ├─ NWP-V.bcmap
│  │  │  ├─ RKSJ-H.bcmap
│  │  │  ├─ RKSJ-V.bcmap
│  │  │  ├─ Roman.bcmap
│  │  │  ├─ UniCNS-UCS2-H.bcmap
│  │  │  ├─ UniCNS-UCS2-V.bcmap
│  │  │  ├─ UniCNS-UTF16-H.bcmap
│  │  │  ├─ UniCNS-UTF16-V.bcmap
│  │  │  ├─ UniCNS-UTF32-H.bcmap
│  │  │  ├─ UniCNS-UTF32-V.bcmap
│  │  │  ├─ UniCNS-UTF8-H.bcmap
│  │  │  ├─ UniCNS-UTF8-V.bcmap
│  │  │  ├─ UniGB-UCS2-H.bcmap
│  │  │  ├─ UniGB-UCS2-V.bcmap
│  │  │  ├─ UniGB-UTF16-H.bcmap
│  │  │  ├─ UniGB-UTF16-V.bcmap
│  │  │  ├─ UniGB-UTF32-H.bcmap
│  │  │  ├─ UniGB-UTF32-V.bcmap
│  │  │  ├─ UniGB-UTF8-H.bcmap
│  │  │  ├─ UniGB-UTF8-V.bcmap
│  │  │  ├─ UniJIS-UCS2-H.bcmap
│  │  │  ├─ UniJIS-UCS2-HW-H.bcmap
│  │  │  ├─ UniJIS-UCS2-HW-V.bcmap
│  │  │  ├─ UniJIS-UCS2-V.bcmap
│  │  │  ├─ UniJIS-UTF16-H.bcmap
│  │  │  ├─ UniJIS-UTF16-V.bcmap
│  │  │  ├─ UniJIS-UTF32-H.bcmap
│  │  │  ├─ UniJIS-UTF32-V.bcmap
│  │  │  ├─ UniJIS-UTF8-H.bcmap
│  │  │  ├─ UniJIS-UTF8-V.bcmap
│  │  │  ├─ UniJIS2004-UTF16-H.bcmap
│  │  │  ├─ UniJIS2004-UTF16-V.bcmap
│  │  │  ├─ UniJIS2004-UTF32-H.bcmap
│  │  │  ├─ UniJIS2004-UTF32-V.bcmap
│  │  │  ├─ UniJIS2004-UTF8-H.bcmap
│  │  │  ├─ UniJIS2004-UTF8-V.bcmap
│  │  │  ├─ UniJISPro-UCS2-HW-V.bcmap
│  │  │  ├─ UniJISPro-UCS2-V.bcmap
│  │  │  ├─ UniJISPro-UTF8-V.bcmap
│  │  │  ├─ UniJISX0213-UTF32-H.bcmap
│  │  │  ├─ UniJISX0213-UTF32-V.bcmap
│  │  │  ├─ UniJISX02132004-UTF32-H.bcmap
│  │  │  ├─ UniJISX02132004-UTF32-V.bcmap
│  │  │  ├─ UniKS-UCS2-H.bcmap
│  │  │  ├─ UniKS-UCS2-V.bcmap
│  │  │  ├─ UniKS-UTF16-H.bcmap
│  │  │  ├─ UniKS-UTF16-V.bcmap
│  │  │  ├─ UniKS-UTF32-H.bcmap
│  │  │  ├─ UniKS-UTF32-V.bcmap
│  │  │  ├─ UniKS-UTF8-H.bcmap
│  │  │  ├─ UniKS-UTF8-V.bcmap
│  │  │  ├─ V.bcmap
│  │  │  └─ WP-Symbol.bcmap
│  │  ├─ pdf.worker.min.mjs
│  │  ├─ standard_fonts
│  │  │  ├─ FoxitDingbats.pfb
│  │  │  ├─ FoxitFixed.pfb
│  │  │  ├─ FoxitFixedBold.pfb
│  │  │  ├─ FoxitFixedBoldItalic.pfb
│  │  │  ├─ FoxitFixedItalic.pfb
│  │  │  ├─ FoxitSerif.pfb
│  │  │  ├─ FoxitSerifBold.pfb
│  │  │  ├─ FoxitSerifBoldItalic.pfb
│  │  │  ├─ FoxitSerifItalic.pfb
│  │  │  ├─ FoxitSymbol.pfb
│  │  │  ├─ LiberationSans-Bold.ttf
│  │  │  ├─ LiberationSans-BoldItalic.ttf
│  │  │  ├─ LiberationSans-Italic.ttf
│  │  │  ├─ LiberationSans-Regular.ttf
│  │  │  ├─ LICENSE_FOXIT
│  │  │  └─ LICENSE_LIBERATION
│  │  └─ wasm
│  │     ├─ jbig2.wasm
│  │     ├─ jbig2_nowasm_fallback.js
│  │     ├─ LICENSE_JBIG2
│  │     ├─ LICENSE_OPENJPEG
│  │     ├─ LICENSE_PDFJS_JBIG2
│  │     ├─ LICENSE_PDFJS_OPENJPEG
│  │     ├─ LICENSE_PDFJS_QCMS
│  │     ├─ LICENSE_PDFJS_QUICKJS
│  │     ├─ LICENSE_QCMS
│  │     ├─ LICENSE_QUICKJS
│  │     ├─ openjpeg.wasm
│  │     ├─ openjpeg_nowasm_fallback.js
│  │     ├─ qcms_bg.wasm
│  │     ├─ quickjs-eval.js
│  │     └─ quickjs-eval.wasm
│  ├─ present-masters
│  │  ├─ aerospace.webp
│  │  ├─ agritech.webp
│  │  ├─ corporate-strategy.webp
│  │  ├─ cyber.webp
│  │  ├─ education.webp
│  │  ├─ engineering.webp
│  │  ├─ environment.webp
│  │  ├─ finance.webp
│  │  ├─ healthcare.webp
│  │  ├─ hr.webp
│  │  ├─ marketing.webp
│  │  ├─ music.webp
│  │  ├─ science.webp
│  │  ├─ tech.webp
│  │  └─ tourism.webp
│  └─ sw.js
├─ README.md
├─ scripts
│  ├─ function-seed.txt
│  ├─ gen-function-manifest.mjs
│  ├─ gen-software-map.mjs
│  ├─ generate-result-sheets.mjs
│  ├─ license-doctor.mjs
│  ├─ license-tools.mjs
│  ├─ missing-functions.mjs
│  └─ production-check.mjs
├─ supabase
│  ├─ cloud_files.sql
│  ├─ email_messages.sql
│  ├─ license_grants.sql
│  ├─ license_trials.sql
│  ├─ share_links.sql
│  ├─ share_mail_log.sql
│  └─ site_stats.sql
├─ tests
│  ├─ big-cells.test.mjs
│  ├─ chart-geometry.test.mjs
│  ├─ cloud.test.mjs
│  ├─ creative-engine.test.mjs
│  ├─ creative-i18n.test.mjs
│  ├─ creative-structure.test.mjs
│  ├─ db-table.test.mjs
│  ├─ document-menu-parts.test.mjs
│  ├─ document-types.test.mjs
│  ├─ draw-embed.test.mjs
│  ├─ draw-group.test.mjs
│  ├─ draw-insert-sheet.test.mjs
│  ├─ draw-insert.test.mjs
│  ├─ draw-link.test.mjs
│  ├─ draw-model.test.mjs
│  ├─ draw-ops.test.mjs
│  ├─ draw-svg.test.mjs
│  ├─ draw-tools.test.mjs
│  ├─ extra-50.test.mjs
│  ├─ formula-advanced.batch1.test.mjs
│  ├─ formula-advanced.batch2.test.mjs
│  ├─ formula-advanced.batch3.test.mjs
│  ├─ formula-advanced.batch3b.test.mjs
│  ├─ formula-advanced.batch5.test.mjs
│  ├─ formula-advanced.batch6.test.mjs
│  ├─ formula-advanced.complex.test.mjs
│  ├─ formula-advanced.info-lambda.test.mjs
│  ├─ formula-advanced.text-finance.test.mjs
│  ├─ formula-bangla-amount.test.mjs
│  ├─ formula-complex-log-bessel.test.mjs
│  ├─ formula-complex-trig.test.mjs
│  ├─ formula-core.advanced.test.mjs
│  ├─ formula-core.all-functions.test.mjs
│  ├─ formula-core.batch1.test.mjs
│  ├─ formula-core.batch2.test.mjs
│  ├─ formula-core.edge.test.mjs
│  ├─ formula-core.integration.test.mjs
│  ├─ formula-core.step2-functions.test.mjs
│  ├─ formula-core.step3-functions.test.mjs
│  ├─ formula-core.test.mjs
│  ├─ formula-database-criteria.test.mjs
│  ├─ formula-database-functions-extra.test.mjs
│  ├─ formula-database-functions.test.mjs
│  ├─ formula-distribution-roundtrip.test.mjs
│  ├─ formula-financial-bond.test.mjs
│  ├─ formula-financial-coupon.test.mjs
│  ├─ formula-financial-discount.test.mjs
│  ├─ formula-financial-duration.test.mjs
│  ├─ formula-financial-price-yield.test.mjs
│  ├─ formula-financial-treasury-bill.test.mjs
│  ├─ formula-hijri-bijoy.test.mjs
│  ├─ formula-lambda.spill.test.mjs
│  ├─ formula-legacy-distributions.test.mjs
│  ├─ formula-legacy-inverse-distributions.test.mjs
│  ├─ formula-legacy-statistical-aliases.test.mjs
│  ├─ formula-matrix-determinant.test.mjs
│  ├─ formula-matrix-inverse-product.test.mjs
│  ├─ formula-munit.test.mjs
│  ├─ formula-parse.test.mjs
│  ├─ formula-regex-edge-cases.test.mjs
│  ├─ formula-statistical-aliases.test.mjs
│  ├─ formula-statistical-distributions-extra.test.mjs
│  ├─ formula-statistical-tests.test.mjs
│  ├─ formula-stdevpa.test.mjs
│  ├─ formula-taka-words.test.mjs
│  ├─ function-manifest.test.mjs
│  ├─ helpers
│  │  └─ spill-sheet.mjs
│  ├─ html-doc.test.mjs
│  ├─ labels-engine.test.mjs
│  ├─ license-grants.test.mjs
│  ├─ license.test.mjs
│  ├─ master-doc.test.mjs
│  ├─ missing-features.integration.test.mjs
│  ├─ missing-features.regression.test.mjs
│  ├─ missing-features.spill.test.mjs
│  ├─ missing-features.stat-batch.test.mjs
│  ├─ missing-features.test.mjs
│  ├─ oracle
│  │  └─ batch1.oracle.json
│  ├─ present-advanced.test.mjs
│  ├─ present-animation.test.mjs
│  ├─ present-arrange.test.mjs
│  ├─ present-colors.test.mjs
│  ├─ present-dock.test.mjs
│  ├─ present-elements.test.mjs
│  ├─ present-export-layouts.test.mjs
│  ├─ present-export-plan.test.mjs
│  ├─ present-export-step3.test.mjs
│  ├─ present-format.test.mjs
│  ├─ present-frames.test.mjs
│  ├─ present-gallery.test.mjs
│  ├─ present-layouts-model.test.mjs
│  ├─ present-layouts.test.mjs
│  ├─ present-master-apply.test.mjs
│  ├─ present-master-view.test.mjs
│  ├─ present-masters.test.mjs
│  ├─ present-model.test.mjs
│  ├─ present-navigator.test.mjs
│  ├─ present-properties.test.mjs
│  ├─ present-shape-catalog.test.mjs
│  ├─ present-shape-text.test.mjs
│  ├─ present-shapes-model.test.mjs
│  ├─ present-shapes.test.mjs
│  ├─ present-showcase.test.mjs
│  ├─ present-style-presets.test.mjs
│  ├─ present-style.test.mjs
│  ├─ present-text-decor.test.mjs
│  ├─ present-transition-model.test.mjs
│  ├─ present-transition.test.mjs
│  ├─ present-transitions.test.mjs
│  ├─ print-async.test.mjs
│  ├─ print-phase3.test.mjs
│  ├─ print-phase4.test.mjs
│  ├─ recovery-policy.test.mjs
│  ├─ remove-duplicates.test.mjs
│  ├─ share-mail.test.mjs
│  ├─ share-snapshot.test.mjs
│  ├─ workbook-backup.test.mjs
│  ├─ workbook-integrity.test.mjs
│  ├─ xlsx-conditional-formatting.test.mjs
│  ├─ xlsx-data-validation.test.mjs
│  ├─ xlsx-named-ranges.test.mjs
│  ├─ xlsx-round-trip.test.mjs
│  └─ xml-form.test.mjs
└─ tsconfig.json

## Formula changes
See docs/CHANGELOG.md for the history of formula function additions (branch add-52-functions).

## Supported functions
Full list of the 526 supported formula functions: see docs/FUNCTIONS.md (auto-generated by `npm run functions:gen`).
