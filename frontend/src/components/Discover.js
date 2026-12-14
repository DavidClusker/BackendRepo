import React, { useState } from 'react';
import axios from 'axios';
import AudioPlayer from './AudioPlayer';
//This receives the collection data we passed from App.js earlier.
function Discover({ collections  = []}) {
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [sounds, setSounds] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  // State variables for saving sounds to collections
  const [selectedCollections, setSelectedCollections] = useState({});
  const [savingSound, setSavingSound] = useState(null);
  const [saveMessages, setSaveMessages] = useState({});
  const [activeSound, setActiveSound] = useState(null);

  const categories = [
    'Nature',
    'Horror',
    'Cinematic',
    'Sci-Fi',
    'Ambience',
    'Animals',
    'Weather'
  ];

  const searchSounds = async (term, pageNumber = 1) => {
    if (!term.trim()) {
      setError('Please enter a sound to search for.');
      return;
    }

    setLoading(true);
    setError('');
    setActiveSound(null);

    try {
      const response = await axios.get(
        '/api/sounds/search',
        {
          params: {
            query: term.trim(),
            page: pageNumber
          }
        }
      );

      if (!Array.isArray(response.data.results)) {
        throw new Error('Invalid API response');
      }

      setSounds(response.data.results);
      setCount(response.data.count);
      setHasNext(Boolean(response.data.next));
      setPage(pageNumber);
      setActiveQuery(term.trim());
      setSearched(true);

    } catch (error) {
      setError('Unable to retrieve sounds. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    searchSounds(query);
  };

  const selectCategory = (category) => {
    setQuery(category);
    searchSounds(category);
  };
  // Function to save a Freesound result to a collection
const saveSoundToCollection = async (sound) => {
  const collectionId = selectedCollections[sound.id];

  if (!collectionId) {
    setSaveMessages(previous => ({
      ...previous,
      [sound.id]: {
        type: 'error',
        text: 'Please select a collection.'
      }
    }));
    return;
  }

  setSavingSound(sound.id);

  setSaveMessages(previous => ({
    ...previous,
    [sound.id]: null
  }));

  try {
    await axios.post(
      `/api/collections/${collectionId}/sounds`,
      {
        freesound_id: sound.id,
        name: sound.name,
        username: sound.username,
        duration: sound.duration,
        preview_url: sound.previews?.['preview-hq-mp3'],
        license: sound.license,
        source_url: sound.url
      }
    );

    setSaveMessages(previous => ({
      ...previous,
      [sound.id]: {
        type: 'success',
        text: 'Sound successfully saved to collection!'
      }
    }));

  } catch (error) {
    const message = error.response?.status === 409
      ? 'This sound is already in your collection.'
      : 'Unable to save sound. Please try again.';

    setSaveMessages(previous => ({
      ...previous,
      [sound.id]: {
        type: 'error',
        text: message
      }
    }));

  } finally {
    setSavingSound(null);
  }
};

  return (
    <div className="discover-page">

      <header className="page-header">
        <p className="eyebrow">EXPLORE YOUR SOUND</p>
        <h1>Discover Sounds</h1>
        <p className="muted">
          Find the perfect sound for your next creative project.
        </p>
      </header>

      <section className="hero-panel">
        <div>
          <p className="eyebrow">POWERED BY FREESOUND</p>
          <h2>Find your next inspiration.</h2>
          <p>
            Explore sound effects, atmospheric recordings
            and creative audio resources.
          </p>
        </div>

        <i className="bi bi-headphones hero-icon"></i>
      </section>

      <form className="search-form" onSubmit={handleSearch}>
        <input
          className="form-control search-input"
          aria-label="Search sounds"
          placeholder="Search rain, footsteps, explosions..."
          value={query}
          maxLength={100}
          onChange={event => setQuery(event.target.value)}
        />

        <button
          className="primary-button"
          disabled={loading}
          type="submit"
        >
          <i className="bi bi-search"></i>
          Search
        </button>
      </form>

      <div className="category-list">
        {categories.map(category => (
          <button
            key={category}
            className={
              activeQuery === category
                ? 'category-button selected'
                : 'category-button'
            }
            disabled={loading}
            onClick={() => selectCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p role="status">Searching Freesound...</p>
      ) : !searched ? (
        <div className="empty-state">
          <i className="bi bi-search"></i>
          <h3>Discover something new</h3>
          <p>Search for a sound or choose a category.</p>
        </div>
      ) : (
        <>
          <div className="section-heading">
            <h2>Search Results</h2>
            <span className="muted">
              {count.toLocaleString()} sounds found
            </span>
          </div>

          {sounds.length === 0 && (
            <div className="empty-state">
              <h3>No sounds found</h3>
              <p>Try a different search term.</p>
            </div>
          )}

          <div className="sound-results">
            {sounds.map(sound => (
              <article className="sound-card" key={sound.id}>

                <div className="sound-card-header">
                  <div className="collection-icon">
                    <i className="bi bi-music-note-beamed"></i>
                  </div>

                  <div className="sound-information">
                    <h3>{sound.name}</h3>
                    <p className="muted">
                      By {sound.username} ·
                      {' '}{Math.round(sound.duration)} seconds
                    </p>
                  </div>
                </div>

                <div className="sound-tags">
                  {(sound.tags || []).slice(0, 5).map(tag => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>

                {activeSound === sound.id ? (
                  <AudioPlayer
                    url={sound.previews?.['preview-hq-mp3']}
                  />
                ) : (
                  <button
                    className="secondary-button"
                    onClick={() => setActiveSound(sound.id)}
                  >
                    <i className="bi bi-play-circle"></i>
                    Load Preview
                  </button>
                )}

                <div className="sound-meta">
                  <span>
                    <i className="bi bi-download"></i>
                    {' '}{sound.num_downloads} downloads
                  </span>

                  <a
                    href={sound.license}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View Licence
                  </a>

                  <a
                    href={sound.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View on Freesound
                  </a>

                  
                </div>
                {/* Save sound to a collection */}
                    <div className="save-sound-section">

                    {collections.length === 0 ? (
                        <p className="muted">
                        Create a collection before saving sounds.
                        </p>
                    ) : (
                        <>
                        <label htmlFor={`collection-select-${sound.id}`}>
                            Save to collection
                        </label>

                        <select
                            id={`collection-select-${sound.id}`}
                            className="form-control"
                            value={selectedCollections[sound.id] || ''}
                            disabled={savingSound === sound.id}
                            onChange={event => {
                            setSelectedCollections(previous => ({
                                ...previous,
                                [sound.id]: event.target.value
                            }));

                            setSaveMessages(previous => ({
                                ...previous,
                                [sound.id]: null
                            }));
                            }}
                        >
                            <option value="">Select a collection</option>

                            {collections.map(collection => (
                            <option
                                key={collection.id}
                                value={collection.id}
                            >
                                {collection.name}
                            </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            className="primary-button"
                            disabled={
                            savingSound !== null ||
                            !selectedCollections[sound.id] ||
                            !sound.previews?.['preview-hq-mp3']
                            }
                            onClick={() => saveSoundToCollection(sound)}
                        >
                            <i className="bi bi-folder-plus"></i>

                            {savingSound === sound.id
                            ? 'Saving...'
                            : 'Save to Collection'}
                        </button>
                        </>
                    )}

                    {saveMessages[sound.id] && (
                        <p
                        className={
                            saveMessages[sound.id].type === 'success'
                            ? 'save-success'
                            : 'save-error'
                        }
                        role={
                            saveMessages[sound.id].type === 'success'
                            ? 'status'
                            : 'alert'
                        }
                        >
                        {saveMessages[sound.id].text}
                        </p>
                    )}

                    </div>
              </article>
            ))}
          </div>

          <div className="pagination-controls">
            <button
              className="secondary-button"
              disabled={page === 1 || loading}
              onClick={() => searchSounds(activeQuery, page - 1)}
            >
              Previous
            </button>

            <span>Page {page}</span>

            <button
              className="secondary-button"
              disabled={!hasNext || loading}
              onClick={() => searchSounds(activeQuery, page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}

    </div>
  );
}

export default Discover;