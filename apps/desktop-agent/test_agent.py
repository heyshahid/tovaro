import os
import threading
import unittest
from unittest.mock import Mock, patch

import actions
import voice


class Actions(unittest.TestCase):
    def setUp(self):
        self.stop = threading.Event()
        self.driver = Mock()
        self.driver.matches.return_value = True
        self.plan = actions.Plan("type", actions.Target(1, 2, 3, "Test", "edit"), "abc")

    def test_preview_and_denial(self):
        confirm = Mock(return_value=False)
        for plan in (self.plan, actions.Plan("click", actions.Target(1, 2, 3, "Test", "button"))):
            confirm.reset_mock()
            args = dict(driver=self.driver, confirm=confirm)
            self.assertEqual(actions.execute(plan, self.stop, **args), "Preview only")
            confirm.assert_not_called()
            self.assertEqual(actions.execute(plan, self.stop, dry_run=False, **args), "Denied")
        self.driver.send.assert_not_called()

    def test_confirm_and_cancel_midway(self):
        self.driver.send.side_effect = lambda *_: self.stop.set()
        result = actions.execute(self.plan, self.stop, driver=self.driver,
                                 confirm=lambda _: True, dry_run=False)
        self.assertEqual(result, "Stopped")
        self.driver.send.assert_called_once_with(self.plan.target, "a")

    def test_revalidation(self):
        self.driver.matches.return_value = False
        self.assertEqual(actions.execute(self.plan, self.stop, driver=self.driver,
                         confirm=lambda _: True, dry_run=False), "Target changed")
        self.driver.send.assert_not_called()
        with self.assertRaises(ValueError):
            actions.Plan("type", self.plan.target, "hello\n")

    def test_stopped_during_confirmation(self):
        def confirm(_):
            self.stop.set()
            return True
        actions.execute(self.plan, self.stop, driver=self.driver, confirm=confirm, dry_run=False)
        self.driver.send.assert_not_called()


class Voice(unittest.TestCase):
    def setUp(self):
        self.stop = threading.Event()
        self.recognizer = Mock()
        self.recognizer.recognize_sphinx.return_value = "time"
        self.audio = Mock()
        self.audio.get_wav_data.return_value = b"wav"

    def test_routing(self):
        for name in ("whisper", "gemini", "deepgram"):
            provider = Mock(return_value="screenshot")
            with patch.dict(os.environ, TOVARO_STT_PROVIDER=name), patch.dict(
                voice.PROVIDERS, {name: provider}
            ):
                result = voice.transcribe(self.recognizer, self.audio, voice.selected(),
                                          self.stop, consent=True)
                self.assertEqual(result, "screenshot")
                provider.assert_called_once_with(b"wav")

    def test_offline_fallback_and_stop(self):
        provider = Mock(side_effect=RuntimeError)
        with patch.dict(voice.PROVIDERS, gemini=provider):
            for name in ("gemini", "sphinx", "unknown"):
                self.assertEqual(voice.transcribe(self.recognizer, self.audio, name, self.stop), "time")
            provider.assert_not_called()
            self.assertEqual(voice.transcribe(self.recognizer, self.audio, "gemini",
                                             self.stop, consent=True), "time")
            self.stop.set()
            self.assertEqual(voice.transcribe(self.recognizer, self.audio, "gemini",
                                             self.stop, consent=True), "")
            provider.assert_called_once()

