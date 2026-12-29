import type { Word } from '../../shared/api'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import styles from './SayStep.module.css'
import { SoundButton } from './SoundButton'
import { StepLayout } from './StepLayout'
import { useRecorder } from './useRecorder'
import { useSound } from './useSound'
import { WordCard } from './WordCard'

interface SayStepProps {
  word: Word
  onNext: (wasRight: boolean) => void
}

/** The child compares their own voice with the word. Nothing is scored, saved or sent. */
export function SayStep({ word, onNext }: SayStepProps) {
  const { t } = useLanguage()
  const recorder = useRecorder()
  const { play, stop, failed } = useSound()
  const { url } = recorder

  function record() {
    stop()
    void recorder.start()
  }

  return (
    <StepLayout
      title={t.say}
      footer={
        <Button
          onClick={() => {
            onNext(true)
          }}
        >
          {t.next}
        </Button>
      }
    >
      <WordCard word={word} />
      <p>{t.sayAloud}</p>
      <SoundButton url={word.audioUrl} />
      <div className={styles.recorder}>
        {(recorder.status === 'idle' || recorder.status === 'starting') && (
          <Button look="quiet" disabled={recorder.status === 'starting'} onClick={record}>
            {t.record}
          </Button>
        )}
        {recorder.status === 'recording' && (
          <Button look="quiet" onClick={recorder.stop}>
            {t.stopRecording}
          </Button>
        )}
        {recorder.status === 'recorded' && url !== undefined && (
          <>
            <Button
              look="quiet"
              onClick={() => void play(...(word.audioUrl === null ? [url] : [word.audioUrl, url]))}
            >
              {t.playBoth}
            </Button>
            <Button look="quiet" onClick={record}>
              {t.recordAgain}
            </Button>
          </>
        )}
      </div>
      <p role="status" className={styles.note}>
        {recorder.status === 'unavailable' && t.noMicrophone}
        {recorder.status === 'recording' && t.recording}
        {recorder.status === 'recorded' && t.recordingPrivate}
      </p>
      {failed && <p role="alert">{t.soundFailed}</p>}
    </StepLayout>
  )
}
