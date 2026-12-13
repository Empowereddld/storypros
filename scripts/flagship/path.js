async (story) => {
  const q = (s) => document.querySelector(s);
  const pause = () => new Promise((done) => setTimeout(done, 20));
  const phase = () => q("[data-phase]")?.dataset.phase;
  const log = [];
  const buttons = () =>
    Array.from(document.querySelectorAll("[data-phase] button")).filter(
      (b) => b.offsetWidth > 0 && !b.disabled,
    );
  const press = async (value) => {
    for (let i = 0; i < 70; i++) {
      const button =
        typeof value === "string"
          ? q(value)
          : buttons().find((b) => value.test(b.innerText.trim()));
      if (button && !button.disabled) {
        button.click();
        await pause();
        return;
      }
      await pause();
    }
    throw Error(
      [
        phase(),
        value,
        buttons()
          .map((b) => b.innerText)
          .join("|"),
      ].join(" "),
    );
  };
  const enter = async (id) => {
    for (let i = 0; i < 70; i++) {
      if (phase() === id) {
        log.push(id);
        return;
      }
      await pause();
    }
    throw Error("Expected " + id + " saw " + phase() + " " + document.body.innerText.slice(-180));
  };
  const intro = async (id) => {
    await enter("intro-" + id);
    await press(/^Start$/i);
  };
  const pick = async (opt) => {
    const target =
      q('[data-answer-option="' + opt.id + '"] button[aria-pressed]:not([aria-label])') ||
      q('[data-choice-id="' + opt.id + '"]') ||
      buttons().find((b) =>
        b.innerText
          .trim()
          .toLowerCase()
          .endsWith(opt.text?.toLowerCase() || "~"),
      );
    if (!target)
      throw Error(
        "No choice " + opt.id + " in " + phase() + " " + document.body.innerText.slice(-175),
      );
    target.click();
    await pause();
    await press(/^Check Answer/i);
  };
  const reset = async () => {
    await press(/^Skip song/i);
    await press(".break-options [data-tactile]");
  };
  await enter("slides");
  // The reader commits its caption and checkpoint after decode (or fallback).
  // Repeated taps while a picture is pending are intentionally coalesced.
  for (const slide of story.slides) {
    const visible = () => q(".reader-voice p")?.textContent.trim() === slide.text.trim();
    for (let i = 0; !visible() && i < 170; i++) await pause();
    if (!visible()) throw Error("Missing slide " + slide.image);
    await press(/^(Next|Done)$/i);
  }
  await intro("questions");
  await enter("comprehension");
  const sound = q('.question-choices button[aria-label^="Hear"]');
  if (sound) {
    sound.click();
    await pause();
    sound.click();
    await pause();
    if (q("[data-answer-option] [aria-pressed=true]")) throw Error("Audio selected an answer");
  }
  for (const [i, item] of story.comprehension_questions.entries()) {
    if (i === 1) {
      await pick(item.options.find((x) => !x.correct));
      await press(/^Yes/i);
      await press(/^Try again/i);
    }
    await pick(item.options.find((x) => x.correct));
    await press(/^Yes/i);
    await press(/^(Next question|See results)/i);
  }
  await intro("sequencing");
  await enter("sequencing");
  for (const frame of story.sequencing_frames
    .slice()
    .sort((a, b) => a.correct_position - b.correct_position)) {
    const pic = buttons().find(
      (b) =>
        b.ariaLabel?.startsWith("Unplaced") &&
        b.querySelector("img")?.src.includes(frame.image.split(".")[0]),
    );
    if (!pic)
      throw Error("Sequencing image " + frame.image + " " + q('[aria-label^="Unplaced"] img')?.src);
    pic.click();
    await pause();
  }
  await press(/^Check Order/i);
  await press(/^Continue/i);
  await enter("brain-break");
  await reset();
  await intro("vocabulary");
  await enter("vocab-intro");
  for (let i = 0; i < 50 && phase() === "vocab-intro"; i++)
    await press(/^(Next|Explore the Word|Done)$/i);
  await enter("vocab-quiz");
  for (const w of story.vocabulary_words)
    for (const item of w.quiz_questions) {
      await pick(item.options.find((x) => x.correct));
      await press(/^Next$/i);
    }
  await intro("sentences");
  await enter("sentence-builder");
  for (const item of story.sentence_frames) {
    await pick(item.choices.find((x) => x.correct));
    if (buttons().some((b) => /^Show me/i.test(b.innerText))) await press(/^Show me/i);
    await press(/^Next$/i);
  }
  await enter("brain-break-2");
  await reset();
  await intro("jokes");
  await enter("joke");
  for (let i = 0; i < 10 && phase() === "joke"; i++) await press(/Next|Tap to see|Keep Going/i);
  await enter("phonological");
  for (const item of story.phonological_items) {
    await pick(item.options.find((x) => x.correct));
    await press(/^Next$/i);
  }
  await intro("retell");
  await enter("delayed-retell");
  await press(/^Done$/);
  await enter("retell-check");
  await press(/^Keep Going/i);
  await enter("personal-connection");
  await press(/^I Shared My Story/i);
  await enter("story-complete");
  await press(/^Continue$/);
  return log;
};
