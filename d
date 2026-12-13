[33mcommit 2c8d79a51f464f4983f6b1679045752a0e34eafe[m[33m ([m[1;36mHEAD -> [m[1;32mmain[m[33m, [m[1;31morigin/main[m[33m, [m[1;31morigin/HEAD[m[33m)[m
Author: kashmirapawar <pawar14.kashmira@gmail.com>
Date:   Wed Dec 9 23:21:19 2026 +0530

    Support all 22 scheduled languages across the platform
    
    Consultations could not start in 17 of the 22 languages of the Eighth
    Schedule (consent was refused unless the language was en/hi/mr/te/ta).
    Consent now accepts every registered language, with written notices in
    13 more of them.
    
    - Case assistant: keep three-letter codes (Santali was read as Sanskrit,
      Konkani and Maithili lost their codes), name Odia correctly, name every
      language and script in the answer instruction, localise fixed replies,
      accept sat-IN style codes.
    - Client updates: month names and the advocate's title in more languages.
    - Documents: short labels for more languages; Meitei Mayek and Ol Chiki
      fonts in PDF/Word and transcript exports (their glyphs were dropped).
    - Web app: Naskh Arabic, Ol Chiki and Meetei Mayek web fonts; right-to-left
      display for Urdu, Sindhi and Kashmiri; offline list of all 23 languages;
      script detection for Arabic-script, Ol Chiki and Meitei text.
    - Page reading: Assamese, Nepali, Sanskrit and Sindhi data in the image,
      and the case language guides which data reads a page.
    - Language detection tells Assamese from Bengali and Sindhi/Kashmiri from
      Urdu; more spellings (Santhali, Boro, Meitei).
    - Cloud speech retries once with automatic detection when an extended
      language's code is refused.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit 75b537a70b9df58ca1b43c90640be72bbce027f1[m
Author: kashmirapawar <pawar14.kashmira@gmail.com>
Date:   Wed Dec 9 19:14:49 2026 +0530

    Recognise on-device engines under Docker Model Runner's listed names
    
    Docker Model Runner pulls Hugging Face models as hf.co/... but lists them
    as huggingface.co/... (and adds :latest to untagged ones), so the set-up
    check never found the downloaded engines and "This computer" failed with
    "the engines downloaded but are not answering yet". Compare model names
    in one canonical form.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit f82b89d827b8606b063e2b4434a83433cef69c98[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 16:48:49 2026 +0530

    Case map readable at a glance; web research tidy-up
    
    - Zoomed out, map records show a large one-line label instead of an icon, so the first view
      at laptop size already reads (names, issues, hearing dates, risks).
    - Web research: final tidy-up from the Insights work.
    
    Full suite 1392 passed, 0 failed; browser check of every page and case section as senior,
    junior and paralegal with no console errors; on this computer: Telugu question 5.9 s,
    document-scoped question 4.3 s, Insights 18.6 s, Organise issues 11.1 s.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit 806853f3e2ca4ee752b6970d5af9ba245628c799[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 16:38:02 2026 +0530

    Case map, Insights, one assistant, role settings, persona home, calmer UI, sturdier answers
    
    Case map: an interactive map of the matter (people, issues and reliefs, facts, evidence
    and documents, events and hearings, tasks, risks and gaps), with linked records, filters,
    search, a detail panel with "Ask about this", and "Organise issues". Deterministic in
    every mode; role- and case-scoped.
    
    Insights: reading between the lines (contradictions, gaps, mismatches, points to prepare
    for, questions for the client), dated next steps, related matters from the advocate's
    other cases, and optional web research (cloud only, on request), each citing the case's
    own records.
    
    One assistant per case: opens from anywhere, widens to full screen, and scopes a question
    to the whole case, one document ("Ask about this document") or the handover notes, with
    voice in the composer only. "Change this..." edits a whole text by typed or spoken
    instruction, shown against the original. Calmer overview without duplicate controls.
    
    Team & roles: 27 permissions that a senior advocate can configure; defaults match the
    standard practice, enforced on the server, audited, reflected in the screens.
    
    Today: a home page shaped by role (senior, junior, paralegal), with all matters one click
    away. Quieter shared styling: fewer borders, softer surfaces, one primary action per view.
    
    Answers: questions scoped to one document, edge cases (blank, long pastes, voice fillers,
    typos in names, other scripts, instructions hidden in records, alphanumeric ids checked),
    faster on this computer (shorter writer replies, fewer rewrites, remembered answers,
    warm-up), and scripts/quality_report.py.
    
    Tests: full suite 1392 passed, 0 failed (Demo Mode); new suites for the map, insights,
    roles, home, document questions and edge cases.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit f4b92d9b265e8a501828554bf1862b1d658b8bad[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 15:32:35 2026 +0530

    On-device search: recalibrate the similarity band (gold 159 -> 166 of 174)
    
    The on-device search model rates relevant records at cosine 0.30-0.45, so with the old band
    (0.40, 0.53) many of them got no vector credit at all. Over 168 gold questions, the band
    (0.30, 0.50) lets the right record clear the bar for 125/136 answerable questions (was 116),
    with one more unanswerable question having a record over the bar (13/27), which the later
    checks refuse.
    
    Full gold set on this computer: 166/174 correct ignoring speed (was 159), Indian languages
    27/28 (was 23), unanswerable 19/19 refused, median answer 7.7 s. Demo suite unchanged
    (1248 passed).
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit e09ec82c89cda9cd064cf833d2632e7fbf48a0f9[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 15:01:04 2026 +0530

    Cloud fallback within budget, client's own words first, romanised Hindi "baare / bataya"
    
    - Quick steps (question rewrite, grading, voice commands) give each cloud model at most half
      of the remaining budget, so an overloaded model leaves time for the next one. Seen today:
      the rewrite waited 12.3 s on one model and was lost.
    - "What did the client say / tell us about X": the client's own consultation lines on X rank
      first (was a "Missing document" checklist line).
    - Romanised Hindi/Marathi/Telugu "ke baare mein ... bataya / kaha / sangitle / gurinchi" are
      recognised as how the question is asked; they were read as missing topic words and pushed
      every record below the bar ("Client ne boundary wall ke baare mein kya bataya?" was Not found
      in Demo Mode).
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit c35bda79dbd6a43d1dc84813ad86874d23bd96cb[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 14:51:27 2026 +0530

    On-device answers: fix missed Indian-language questions, contradictory "Not found", speed
    
    - Search: the on-device writer pads its rephrasings ("Please provide / identify the ...
      associated with this case", "periodic rent"). Those words appear in no record, and they
      diluted the question's own words until every record fell below the cut-off. For on-device
      rewrites, request verbs are dropped and absent rephrasing words no longer count. Telugu
      "monthly rent" and Marathi "FIR number" are now answered (were "Not found").
    - Search: with the on-device search model, an Indian-script question is also searched by its
      English rendering (one call), keeping the better match per record (0.30 -> 0.45).
    - Compound questions: a record counts for every part it answers, not only its best one, so
      "FIR 234/2021 at Kothrud police station" no longer ends with "Not found: which police station".
    - Speed: the answer step no longer writes follow-up questions nobody used; the rewrite step
      no longer copies the question back when there is no conversation; fewer variants on device.
    - Answers keep the records' digits (no "११8/२०२३").
    - Tests for each, using the exact rewrites the on-device writer produced.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit 3d420a8fe8eb926d7ac84dc2ce6718755161d55d[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 11:13:16 2026 +0530

    Detect the spoken language on this computer; answer case-status questions
    
    - Speech on this computer: a language check (Whisper base) runs before
      choosing the recogniser. English speech uses the English model whatever the
      case's language; for Indian languages the case's language stands, except a
      clear switch between language families (e.g. Telugu on a Hindi case).
      Previously English on a Hindi case came out as Hindi-script gibberish.
    - Questions like "what's the real status with the case, and what's the real
      issue?" now get the case overview, answered as a whole (no "Not found" for
      the second part).
    - Tests for both (backend and speech service).
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit 8fb60858086f46e59c2627d039e341dd1f720712[m
Author: AbhijeetSonar21 <40014538+AbhijeetSonar21@users.noreply.github.com>
Date:   Wed Dec 9 10:44:36 2026 +0530

    Revamp CaseSaathi into a professional, multilingual legal workspace
    
    - Grounded case Q&A rebuilt test-first: per-case isolation, hybrid search
      (keyword + vectors), verified citations, "not found" when records are silent;
      gold question set incl. Hindi, Marathi and Telugu questions.
    - New design system (Next.js 14, Tailwind, Radix): case workspace, cases home,
      tasks, court formats, audit trail; laptop-first and responsive.
    - Voice-first everywhere: dictation, voice case creation, voice commands.
    - Translation from any Indian language to any other; selection editing with
      quick rewrites in every long-form editor.
    - Court-formatted documents from uploaded Word/PDF formats; Word and PDF export.
    - Version history, restore and audit trail for facts and records.
    - One `docker compose up`: choose in the app where the assistant runs:
      Cloud (Gemini, Sarvam), This computer (Gemma 4, EmbeddingGemma,
      IndicConformer speech, Tesseract; one-time download) or Demo.
    - Backend test suite (1050+ tests) covering demo, cloud and on-device modes.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

[33mcommit 8c92d35fc81e651fe94558de6a7b7485099f3ced[m
Author: Akshat Parashar <145288745+AkshatP07@users.noreply.github.com>
Date:   Mon Nov 30 21:36:15 2026 +0530

    readme fix

[33mcommit 34e3c0ccc438be06d93436e6ae4eaa4e3262b0f4[m
Author: akshat <mejatin03@gmail.com>
Date:   Mon Nov 30 21:33:26 2026 +0530

    readme fix

[33mcommit 257f45d59cdcb0d2840d3569b9b827c195a9785f[m
Author: akshat <mejatin03@gmail.com>
Date:   Mon Nov 30 21:16:30 2026 +0530

    Initial commit
