import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Discover from './components/Discover';
import AudioPlayer from './components/AudioPlayer';
import './App.css';

// Use the same origin in production; CRA proxies API requests during development.
const API_BASE = '/api/collections';

function App() {
  // State variables to manage our data
  const [collections, setCollections] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [nameError, setNameError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activePage, setActivePage] = useState('collections');
  // State variables for viewing saved collection sounds
 const [selectedCollection, setSelectedCollection] = useState(null);
 const [collectionSounds, setCollectionSounds] = useState([]);
 const [soundsLoading, setSoundsLoading] = useState(false);
 const [soundsError, setSoundsError] = useState('');
 const [activeSound, setActiveSound] = useState(null);
 const [removingSound, setRemovingSound] = useState(null);


  // useEffect hook runs when the component mounts
  useEffect(() => {
    fetchCollection();
  }, []);

  // Function to fetch all collections from the backend
  const fetchCollection = async () => {
   /* try {
      const response = await axios.get(`${API_BASE}/items/`);
      setItems(response.data);
      console.info(`[items] Loaded ${response.data.length} items`);
    } catch (error) {
      console.error("[items] Error fetching items:", error);
    }
  };*/
   try {
      const response = await axios.get(API_BASE);
      setCollections(response.data);
    } catch (error) {
      setError('Unable to load collections. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Function to create a new item changed to collection
  const createCollection = async () => {
   /* try {
      const response = await axios.post(`${API_BASE}/items/`, {
        name,
        description
      });
      setItems([...items, response.data]);
      console.info(`[items] Created item ${response.data.id}`);
      setName('');
      setDescription('');
      setNameError('');
    } catch (error) {
      console.error("[items] Error creating item:", error);
    }
  };*/
    const response = await axios.post(API_BASE, {
      name: name.trim(),
      description: description.trim()
    });

    setCollections(previous => [...previous, response.data]);
  };

  // Function to update an existing item
  const updateCollection = async () => {
   /* try {
      const response = await axios.put(`${API_BASE}/items/${editingId}`, {
        name,
        description
      });
      setItems(items.map(item => item.id === editingId ? response.data : item));
      console.info(`[items] Updated item ${response.data.id}`);
      setEditingId(null);
      setName('');
      setDescription('');
      setNameError('');
    } catch (error) {
      console.error("[items] Error updating item:", error);
    }
  };*/
  const response = await axios.put(
      `${API_BASE}/${editingId}`,
      {
        name: name.trim(),
        description: description.trim()
      }
    );

    setCollections(previous =>
      previous.map(collection =>
        collection.id === editingId
          ? response.data
          : collection
      )
    );
    
    if (selectedCollection?.id === editingId) {
      setSelectedCollection(response.data);
    }
  };

  // Function to delete an item
  const deleteCollection = async (id) => {
    if (!window.confirm('Delete this sound collection?')) {
      return;
    }
    /*try {
      await axios.delete(`${API_BASE}/items/${id}`);
      setItems(items.filter(item => item.id !== id));
      console.info(`[items] Deleted item ${id}`);
    } catch (error) {
      console.error("[items] Error deleting item:", error);
    }
  };*/
  try {
      setError('');
      await axios.delete(`${API_BASE}/${id}`);

      setCollections(previous =>
        previous.filter(collection => collection.id !== id)
      );

      if (editingId === id) cancelEdit();
      if (selectedCollection?.id === id) {
        setSelectedCollection(null);
        setCollectionSounds([]);
        setActiveSound(null);
        setSoundsError('');
      }
    } catch (error) {
      setError('Unable to delete collection.');
    }
  };

// Function to retrieve saved sounds from a collection
const viewCollectionSounds = async (collection) => {
  setSelectedCollection(collection);
  setCollectionSounds([]);
  setActiveSound(null);
  setSoundsError('');
  setSoundsLoading(true);

  try {
    const response = await axios.get(
      `${API_BASE}/${collection.id}/sounds`
    );

    setCollectionSounds(response.data);

  } catch (error) {
    setSoundsError('Unable to load saved sounds.');
  } finally {
    setSoundsLoading(false);
  }
};


// Function to remove a saved sound from a collection
const removeCollectionSound = async (soundId) => {
  if (!window.confirm('Remove this sound from your collection?')) {
    return;
  }

  setSoundsError('');
  setRemovingSound(soundId);

  try {
    await axios.delete(
      `${API_BASE}/${selectedCollection.id}/sounds/${soundId}`
    );

    setCollectionSounds(previous =>
      previous.filter(sound => sound.id !== soundId)
    );

    if (activeSound === soundId) {
      setActiveSound(null);
    }

  } catch (error) {
    setSoundsError('Unable to remove sound. Please try again.');
  } finally {
    setRemovingSound(null);
  }
};

  // Function to start editing an item
  const startEdit = (collection) => {
    setEditingId(collection.id);
    setName(collection.name);
    setDescription(collection.description);
    setNameError('');
    setError('');
  };

  // Function to cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setNameError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setNameError('Please enter a valid collection name.');
      return;
    }

    setNameError('');
    setError('');
    setSaving(true);
    
    try {
      if (editingId !== null) {
        await updateCollection();
      } else {
        await createCollection();
      }

      cancelEdit();
    } catch (error) {
      setError('Unable to save collection. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
        <div className="soundspace">

      <aside className="sidebar">
        <div className="brand">
          <i className="bi bi-soundwave"></i>
          Sound<span>Space</span>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="navigation">
          <button
              className={activePage === 'discover' ? 'active' : ''}
              onClick={() => setActivePage('discover')}
            >
              <i className="bi bi-search"></i>
              Discover
            </button>

          <button
            className={activePage === 'collections' ? 'active' : ''}
            onClick={() => setActivePage('collections')}
          >
            <i className="bi bi-folder2-open"></i>
            Collections
          </button>

          <button disabled>
            <i className="bi bi-heart"></i>
            Favourites
          </button>

          <button disabled>
            <i className="bi bi-bar-chart"></i>
            Popular Sounds
          </button>

          <button disabled>
            <i className="bi bi-book"></i>
            Learn
          </button>
        </nav>

        <div className="sidebar-footer">
          <i className="bi bi-headphones"></i>
          Built for creators.
        </div>
      </aside>

      <main className="main-content">
        {activePage === 'discover' ? (
            <Discover collections={collections} />
          ) : (
            <>

        <header className="page-header">
          <p className="eyebrow">YOUR SOUND WORKSPACE</p>
          <h1>My Collections</h1>
          <p className="muted">
            Organise your sound effects and creative projects
            in one place.
          </p>
        </header>

        <section className="hero-panel">
          <div>
            <p className="eyebrow">SOUNDSPACE</p>
            <h2>Every great story has a sound.</h2>
            <p>
              Build your personal library of sound effects
              for your next creative project.
            </p>
          </div>

          <i className="bi bi-soundwave hero-icon"></i>
        </section>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <section className="collection-form">
          <h2>
            {editingId !== null
              ? 'Edit Collection'
              : 'Create a Collection'}
          </h2>

          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="collection-name">
              Collection name
            </label>

            <input
              id="collection-name"
              className="form-control"
              placeholder="e.g. Horror Sound Effects"
              value={name}
              maxLength={100}
              required
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'name-error' : undefined}
              onChange={event => {
                setName(event.target.value);
                if (event.target.value.trim()) setNameError('');
              }}
            />

            {nameError && (
              <p id="name-error" className="field-error" role="alert">
                {nameError}
              </p>
            )}

            <label htmlFor="collection-description">
              Description
            </label>

            <textarea
              id="collection-description"
              className="form-control"
              placeholder="What is this collection for?"
              value={description}
              maxLength={500}
              rows={3}
              onChange={event =>
                setDescription(event.target.value)
              }
            />

            <div className="form-actions">
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                <i className="bi bi-plus-lg"></i>
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Create Collection'}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="collections-section">
          <div className="section-heading">
            <h2>Your Collections</h2>
            <span className="muted">
              {collections.length} collections
            </span>
          </div>

          {loading ? (
            <p role="status">Loading collections...</p>
          ) : collections.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-folder2-open"></i>
              <h3>No collections yet</h3>
              <p>Create your first sound collection above.</p>
            </div>
          ) : (
            <div className="collection-grid">
              {collections.map(collection => (
                <article
                  className="collection-card"
                  key={collection.id}
                >
                  <div className="collection-icon">
                    <i className="bi bi-folder-fill"></i>
                  </div>

                  <h3>{collection.name}</h3>

                  <p>
                    {collection.description || 'No description'}
                  </p>

                  <div className="card-actions">
                    <button
                      type="button"
                      className="primary-button"
                      disabled={soundsLoading || removingSound !== null}
                      onClick={() => viewCollectionSounds(collection)}
                      aria-label={`View sounds in ${collection.name}`}
                    >
                      <i className="bi bi-music-note-list"></i>
                      View Sounds
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() => startEdit(collection)}
                      aria-label={`Edit ${collection.name}`}
                    >
                      <i className="bi bi-pencil"></i> Edit
                    </button>

                    <button
                      className="delete-button"
                      onClick={() =>
                        deleteCollection(collection.id)
                      }
                      aria-label={`Delete ${collection.name}`}
                    >
                      <i className="bi bi-trash"></i> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        {/* Display sounds saved inside the selected collection */}
          {selectedCollection && (
            <section className="saved-sounds-section">

              <div className="section-heading">
                <div>
                  <p className="eyebrow">YOUR SOUND LIBRARY</p>
                  <h2>{selectedCollection.name}</h2>
                  <p className="muted">
                    {collectionSounds.length} saved sounds
                  </p>
                </div>

                <button
                  className="secondary-button"
                  disabled={soundsLoading || removingSound !== null}
                  onClick={() => {
                    setSelectedCollection(null);
                    setCollectionSounds([]);
                    setActiveSound(null);
                    setSoundsError('');
                  }}
                >
                  Close
                </button>
              </div>

              {soundsError && (
                <div className="alert alert-danger" role="alert">
                  {soundsError}
                </div>
              )}

              {soundsLoading ? (
                <p role="status">Loading saved sounds...</p>
              ) : collectionSounds.length === 0 ? (
                <div className="empty-state">
                  <i className="bi bi-music-note-list"></i>
                  <h3>No saved sounds yet</h3>
                  <p>Discover sounds and save them to this collection.</p>
                </div>
              ) : (
                <div className="sound-results">
                  {collectionSounds.map(sound => (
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

                      {activeSound === sound.id ? (
                        <AudioPlayer url={sound.preview_url} />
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
                        <a
                          href={sound.license}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View Licence
                        </a>

                        <a
                          href={sound.source_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View on Freesound
                        </a>
                      </div>

                      <div className="card-actions">
                        <button
                          className="delete-button"
                          disabled={removingSound !== null}
                          onClick={() => removeCollectionSound(sound.id)}
                        >
                          <i className="bi bi-trash"></i>
                          {removingSound === sound.id
                            ? 'Removing...'
                            : 'Remove Sound'}
                        </button>
                      </div>

                    </article>
                  ))}
                </div>
              )}

            </section>
          )}

        <footer className="page-footer">
          SoundSpace · Cloud Application Development
        </footer>

          </>

          )}

      </main>
    </div>
  );
}

export default App;