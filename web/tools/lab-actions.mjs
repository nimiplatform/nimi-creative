import assert from 'node:assert/strict'

// Exercise the controls in the embedded product, including playback and computed results.
export async function exerciseSample(lab, id) {
  const stage = lab.frameLocator('iframe').locator('[data-sample="' + id + '"]')
  const at = (selector) => stage.locator(selector)
  const toggle = async (selector, index) => {
    const button = at(selector).nth(index)
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true', id)
  }
  const slide = async (selector, key = 'End') => {
    const input = at(selector).first()
    const first = await input.inputValue()
    await input.press(key)
    assert.notEqual(await input.inputValue(), first, id)
  }
  const changed = async (selector, action) => {
    const before = await at(selector).innerText()
    await action()
    assert.notEqual(await at(selector).innerText(), before, id)
  }
  const play = async () => {
    const button = at('.nm-play')
    const time = at('.nm-seek')
    await button.click()
    await at('.nm-play .lucide-pause').waitFor()
    if (id === 'audio.separate' || id === 'audio.voice.convert') {
      await time.press('End')
      await at('.nm-play .lucide-rotate-ccw').waitFor()
      assert.equal(await time.inputValue(), await time.getAttribute('max'), id)
      if (id === 'audio.voice.convert') {
        await time.press('ArrowLeft')
        await at('.nm-play .lucide-play').waitFor()
        await button.click()
        await at('.nm-play .lucide-rotate-ccw').waitFor()
      }
      await button.click()
      await at('.nm-play .lucide-pause').waitFor()
    }
    await time.evaluate(
      (el) =>
        new Promise((resolve, reject) => {
          const start = performance.now()
          function check() {
            if (el.valueAsNumber > 0.06 && el.valueAsNumber < Number(el.max)) resolve()
            else if (performance.now() - start > 2500) reject(Error('Playback did not advance'))
            else requestAnimationFrame(check)
          }
          check()
        }),
    )
    await button.click()
  }
  if (id.startsWith('video.')) {
    const box = await at('.nm-shot').boundingBox()
    const screen = await at('.nm-screen').boundingBox()
    assert.ok(box.width <= screen.width + 1 && box.height <= screen.height + 1, id)
    await play()
    if (id === 'video.generate' || id === 'video.portrait.animate') {
      await toggle('.nm-tabs button', 0)
      await at('.nm-shot img:visible').waitFor()
      await toggle('.nm-tabs button', 1)
    } else {
      await slide('.nm-wipe')
      await at('.nm-wipe').press('Home')
      await toggle('.nm-tabs button', id === 'video.transform' ? 1 : 0)
    }
    await slide('.nm-seek')
    return
  }
  switch (id) {
    case 'vision.head_reconstruct':
      await at('.face-loading').waitFor({ state: 'hidden' })
      await toggle('.face-tools button', 0)
      if (await at('.face-views').count()) await toggle('.face-views button', 1)
      else await slide('.face-controls input')
      assert.ok(await at('.face-tools a').getAttribute('href'))
      break
    case 'vision.face_track':
      await at('.face-loading').waitFor({ state: 'hidden' })
      await slide('.face-scrub input')
      assert.ok(await at('video').evaluate((v) => v.currentTime > 9))
      break
    case 'world.generate':
      await toggle('.spatial-modes button', 1)
      await at('.spatial-zoom button, .spatial-still').first().waitFor()
      if (await at('.spatial-zoom').count()) {
        const night = at('.spatial-zoom button').first()
        const previous = await night.getAttribute('aria-label')
        await night.click()
        assert.notEqual(await night.getAttribute('aria-label'), previous)
      }
      break
    case 'image.normal_map':
      await toggle('.spatial-modes button', 1)
      await slide('.spatial-strength input')
      break
    case 'document.ocr':
      await at('input[type=search]').fill('water')
      const zoom = at('.na-zoom')
      const prior = await zoom.getAttribute('aria-pressed')
      await zoom.click()
      assert.notEqual(await zoom.getAttribute('aria-pressed'), prior)
      await at('.na-text mark').first().waitFor()
      break
    case 'document.layout':
      await changed('.na-dial', () => toggle('.na-presets button', 0))
      break
    case 'vision.hand_landmarks':
      await changed('.na-dial output', () => at('.na-dial button').last().click())
      await toggle('.na-tabs button', 2)
      await slide('.na-rotate input')
      break
    case 'text.rerank':
      await changed('.na-passage', () => toggle('.na-tabs button', 1))
      break
    case 'text.generate':
      await changed('.nt-answer', () => at('[role=tab]').nth(1).click())
      break
    case 'text.embed':
      await changed('.nt-results', () => toggle('.na-tabs button', 1))
      break
    case 'text.decide':
      await toggle('.nt-options button', 1)
      assert.match(await at('output').innerText(), /94%/)
      await changed('.nt-options', () => toggle('.na-tabs button', 0))
      assert.equal(await at('.nt-options code').count(), 0)
      break
    case 'text.annotate':
      await changed('output', () => toggle('.nt-tokens button', 1))
      break
    case 'vision.locate':
      await changed('.platform-locate-readout', () => toggle('.platform-locate-chips button', 2))
      break
    case 'image.generate':
    case 'image.upscale':
      await slide('.platform-compare-range')
      break
    case 'image.face_swap':
      await toggle('.platform-compare-quickbar button', 0)
      break
    case 'audio.speaker.embed':
      await changed('output', () => at('[data-compare=peiyu]').click())
      await at('[data-listen=reference]').click()
      await at('[data-listen=reference] .lucide-pause').waitFor()
      break
    case 'audio.synthesize':
      await toggle('button[aria-pressed]', 1)
      await at('.platform-audio-playbtn').click()
      await at('.platform-audio-playbtn.is-playing').waitFor()
      break
    case 'audio.transcribe':
      await at('.platform-transcribe-row').nth(1).click()
      await at('.platform-transcribe-row.is-active').waitFor()
      break
    case 'voice.create':
      await at('.platform-voice-listen-btn').last().click()
      await at('.platform-voice-listen-btn.is-playing').waitFor()
      break
    case 'realtime.interact':
      await at('.platform-realtime-actions button').first().click()
      await at('.platform-realtime-actions .is-playing').waitFor()
      await at('.platform-bargein-btn').click()
      await at('.platform-realtime-caption-cut').waitFor()
      break
    case 'audio.sound_effect.generate':
    case 'music.generate':
      await toggle('.nm-tabs button', id === 'audio.sound_effect.generate' ? 0 : 1)
      await play()
      break
    case 'audio.separate':
      await toggle('.nm-tabs button', 0)
      await toggle('.nm-mixer button', 0)
      assert.equal(await at('.nm-mixer [aria-pressed=true]').count(), 1)
      await toggle('.nm-tabs button', 1)
      await toggle('.nm-tabs button', 2)
      assert.equal(await at('.nm-mixer [aria-pressed=true]').count(), 1)
      await toggle('.nm-mixer button', 2)
      await play()
      break
    case 'audio.voice.convert':
      await toggle('.nm-mixer button', 1)
      await play()
      break
    case 'music.transcribe':
      await slide('.nm-score input')
      await play()
      break
    default:
      assert.fail('Add a journey for ' + id)
  }
}
