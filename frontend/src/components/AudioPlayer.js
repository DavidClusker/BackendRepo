import React, { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';

function AudioPlayer({ url }) {
  const waveformRef = useRef(null);
  const playerRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!url || !waveformRef.current) return;

    let disposed = false;

    setReady(false);
    setPlaying(false);
    setError('');

    const player = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: '#55466f',
      progressColor: '#a78bfa',
      cursorColor: '#f3f4f6',
      barWidth: 3,
      barGap: 2,
      barRadius: 3,
      height: 55,
      normalize: true
    });

    playerRef.current = player;

    player.on('ready', () => {
      if (!disposed) {
        setReady(true);
        setError('');
      }
    });

    player.on('play', () => {
      if (!disposed) setPlaying(true);
    });

    player.on('pause', () => {
      if (!disposed) setPlaying(false);
    });

    player.on('finish', () => {
      if (!disposed) setPlaying(false);
    });

    player.on('error', (err) => {
      if (disposed || err?.name === 'AbortError') return;

      console.error('WaveSurfer error:', err);
      setError('Audio preview unavailable.');
    });

    player.load(url).catch((err) => {
      if (disposed || err?.name === 'AbortError') return;

      console.error('Audio loading failed:', err);
      setError('Unable to load audio preview.');
    });

    return () => {
      disposed = true;
      player.destroy();
      playerRef.current = null;
    };
  }, [url]);

  const togglePlayback = async () => {
    try {
      await playerRef.current?.playPause();
    } catch (err) {
      console.error('Playback failed:', err);
      setError('Unable to play audio preview.');
    }
  };

  if (!url) {
    return <p className="muted">No preview available.</p>;
  }

  return (
    <div className="audio-player">
      <button
        type="button"
        className="primary-button"
        disabled={!ready || Boolean(error)}
        aria-label={playing ? 'Pause preview' : 'Play preview'}
        onClick={togglePlayback}
      >
        <i className={
          playing ? 'bi bi-pause-fill' : 'bi bi-play-fill'
        }></i>
      </button>

      <div
        className="waveform"
        ref={waveformRef}
      />

      {!ready && !error && (
        <span className="muted">Loading audio...</span>
      )}

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default AudioPlayer;