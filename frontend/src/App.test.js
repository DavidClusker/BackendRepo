import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import axios from 'axios';
import App from './App';

jest.mock('axios');

jest.mock('wavesurfer.js', () => ({
  __esModule: true,
  default: {
    create: jest.fn(() => ({
      on: jest.fn(),
      un: jest.fn(),
      load: jest.fn().mockResolvedValue(undefined),
      playPause: jest.fn().mockResolvedValue(undefined),
      destroy: jest.fn(),
      isPlaying: jest.fn(() => false),
      getDuration: jest.fn(() => 0),
      getCurrentTime: jest.fn(() => 0),
      seekTo: jest.fn()
    }))
  }
}));

beforeEach(() => {
  jest.resetAllMocks();

  axios.get.mockResolvedValue({
    data: []
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Test 1 - Application renders correctly
test('renders SoundSpace collections page', async () => {
  render(<App />);

  expect(
    screen.getByRole('heading', { name: 'My Collections' })
  ).toBeInTheDocument();

  expect(
    await screen.findByText('No collections yet')
  ).toBeInTheDocument();
});

// Test 2 - Empty name validation
test('rejects an empty collection name', async () => {
  render(<App />);

  await screen.findByText('No collections yet');

  fireEvent.click(
    screen.getByRole('button', { name: 'Create Collection' })
  );

  expect(
    screen.getByText('Please enter a valid collection name.')
  ).toBeInTheDocument();

  expect(axios.post).not.toHaveBeenCalled();
});

// Test 3 - Whitespace validation
test('rejects a whitespace-only collection name', async () => {
  render(<App />);

  await screen.findByText('No collections yet');

  fireEvent.change(
    screen.getByLabelText('Collection name'),
    { target: { value: '   ' } }
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Create Collection' })
  );

  expect(
    screen.getByText('Please enter a valid collection name.')
  ).toBeInTheDocument();

  expect(axios.post).not.toHaveBeenCalled();
});

// Test 4 - Display existing collections
test('displays collections returned by the API', async () => {
  axios.get.mockResolvedValue({
    data: [
      {
        id: 1,
        name: 'Horror Sounds',
        description: 'Sounds for horror films'
      }
    ]
  });

  render(<App />);

  expect(
    await screen.findByText('Horror Sounds')
  ).toBeInTheDocument();

  expect(
    screen.getByText('Sounds for horror films')
  ).toBeInTheDocument();

  expect(axios.get).toHaveBeenCalledWith('/api/collections');
});

// Test 5 - Create a collection
test('creates a new sound collection', async () => {
  axios.post.mockResolvedValue({
    data: {
      id: 1,
      name: 'Nature Sounds',
      description: 'Forest and rain sounds'
    }
  });

  render(<App />);

  await screen.findByText('No collections yet');

  fireEvent.change(
    screen.getByLabelText('Collection name'),
    { target: { value: 'Nature Sounds' } }
  );

  fireEvent.change(
    screen.getByLabelText('Description'),
    { target: { value: 'Forest and rain sounds' } }
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Create Collection' })
  );

  await waitFor(() => {
    expect(axios.post).toHaveBeenCalledWith(
      '/api/collections',
      {
        name: 'Nature Sounds',
        description: 'Forest and rain sounds'
      }
    );
  });

  expect(
    await screen.findByText('Nature Sounds')
  ).toBeInTheDocument();
});

// Test 6 - Update a collection
test('updates an existing collection', async () => {
  axios.get.mockResolvedValue({
    data: [
      {
        id: 1,
        name: 'Original Name',
        description: 'Original description'
      }
    ]
  });

  axios.put.mockResolvedValue({
    data: {
      id: 1,
      name: 'Updated Sounds',
      description: 'Original description'
    }
  });

  render(<App />);

  await screen.findByText('Original Name');

  fireEvent.click(
    screen.getByRole('button', { name: 'Edit Original Name' })
  );

  fireEvent.change(
    screen.getByLabelText('Collection name'),
    { target: { value: 'Updated Sounds' } }
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Save Changes' })
  );

  expect(
    await screen.findByText('Updated Sounds')
  ).toBeInTheDocument();

  expect(axios.put).toHaveBeenCalledWith(
    '/api/collections/1',
    {
      name: 'Updated Sounds',
      description: 'Original description'
    }
  );
});

// Test 7 - Delete a collection
test('deletes an existing collection', async () => {
  axios.get.mockResolvedValue({
    data: [
      {
        id: 1,
        name: 'Temporary Sounds',
        description: 'Test collection'
      }
    ]
  });

  axios.delete.mockResolvedValue({
    data: { message: 'Collection deleted successfully' }
  });

  jest.spyOn(window, 'confirm').mockReturnValue(true);

  render(<App />);

  await screen.findByText('Temporary Sounds');

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Delete Temporary Sounds'
    })
  );

  await waitFor(() => {
    expect(axios.delete).toHaveBeenCalledWith(
      '/api/collections/1'
    );

    expect(
      screen.queryByText('Temporary Sounds')
    ).not.toBeInTheDocument();
  });
});

// Test 8 - API failure handling
test('displays an error when the API is unavailable', async () => {
  axios.get.mockRejectedValue(
    new Error('Network error')
  );

  render(<App />);

  expect(
    await screen.findByText(
      'Unable to load collections. Check your connection.'
    )
  ).toBeInTheDocument();
});

// Mock data for SoundSpace discovery and saved sound tests

const mockCollection = {
  id: 1,
  name: 'Nature Sounds',
  description: 'Forest and rain sounds'
};

const mockSound = {
  id: 12345,
  name: 'Rain in the Forest.wav',
  username: 'test_creator',
  duration: 30.5,
  previews: {
    'preview-hq-mp3': 'https://example.com/rain.mp3'
  },
  license: 'https://creativecommons.org/licenses/by/4.0/',
  url: 'https://freesound.org/s/12345/',
  tags: ['rain', 'nature', 'forest'],
  num_downloads: 100
};

const mockSavedSound = {
  id: 10,
  collection_id: 1,
  freesound_id: 12345,
  name: mockSound.name,
  username: mockSound.username,
  duration: mockSound.duration,
  preview_url: mockSound.previews['preview-hq-mp3'],
  license: mockSound.license,
  source_url: mockSound.url
};

// Helper function to mock SoundSpace API responses
const mockSoundSpaceAPI = () => {
  axios.get.mockImplementation((url) => {
    if (url === '/api/collections') {
      return Promise.resolve({
        data: [mockCollection]
      });
    }

    if (url === '/api/sounds/search') {
      return Promise.resolve({
        data: {
          count: 1,
          next: null,
          results: [mockSound]
        }
      });
    }

    if (url === '/api/collections/1/sounds') {
      return Promise.resolve({
        data: [mockSavedSound]
      });
    }

    return Promise.reject(
      new Error(`Unexpected API request: ${url}`)
    );
  });
};

// Helper function to navigate to Discover and search
const searchForRain = async () => {
  await screen.findByText('Nature Sounds');

  fireEvent.click(
    screen.getByRole('button', { name: 'Discover' })
  );

  fireEvent.change(
    screen.getByLabelText('Search sounds'),
    { target: { value: 'rain' } }
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Search', exact: true })
  );

  await screen.findByText('Rain in the Forest.wav');
};

// Helper function to open a saved sound collection
const openNatureCollection = async () => {
  await screen.findByText('Nature Sounds');

  fireEvent.click(
    screen.getByRole('button', {
      name: 'View sounds in Nature Sounds'
    })
  );

  await screen.findByText('Rain in the Forest.wav');
};

// Test 9 - Search and display Freesound results
test('searches and displays Freesound results', async () => {
  mockSoundSpaceAPI();

  render(<App />);

  await searchForRain();

  expect(
    screen.getByText('Rain in the Forest.wav')
  ).toBeInTheDocument();

  expect(axios.get).toHaveBeenCalledWith(
    '/api/sounds/search',
    {
      params: {
        query: 'rain',
        page: 1
      }
    }
  );

  expect(
    screen.getByText('View Licence')
  ).toBeInTheDocument();
});
// Test 10 - Reject an empty sound search
test('rejects an empty sound search', async () => {
  mockSoundSpaceAPI();

  render(<App />);

  await screen.findByText('Nature Sounds');

  fireEvent.click(
    screen.getByRole('button', { name: 'Discover' })
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Search', exact: true })
  );

  expect(
    screen.getByText('Please enter a sound to search for.')
  ).toBeInTheDocument();

  expect(axios.get).not.toHaveBeenCalledWith(
    '/api/sounds/search',
    expect.anything()
  );
});

// Test 11 - Save a Freesound result to a collection
test('saves a sound to an existing collection', async () => {
  mockSoundSpaceAPI();

  axios.post.mockResolvedValue({
    data: mockSavedSound
  });

  render(<App />);

  await searchForRain();

  fireEvent.change(
    screen.getByLabelText('Save to collection'),
    { target: { value: '1' } }
  );

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Save to Collection'
    })
  );

  expect(
    await screen.findByText(
      'Sound successfully saved to collection!'
    )
  ).toBeInTheDocument();

  expect(axios.post).toHaveBeenCalledWith(
    '/api/collections/1/sounds',
    {
      freesound_id: 12345,
      name: mockSound.name,
      username: mockSound.username,
      duration: mockSound.duration,
      preview_url: mockSound.previews['preview-hq-mp3'],
      license: mockSound.license,
      source_url: mockSound.url
    }
  );
});

// Test 12 - Handle duplicate sound conflicts
test('displays an error when saving a duplicate sound', async () => {
  mockSoundSpaceAPI();

  axios.post.mockRejectedValue({
    response: {
      status: 409
    }
  });

  render(<App />);

  await searchForRain();

  fireEvent.change(
    screen.getByLabelText('Save to collection'),
    { target: { value: '1' } }
  );

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Save to Collection'
    })
  );

  expect(
    await screen.findByText(
      'This sound is already in your collection.'
    )
  ).toBeInTheDocument();
});

// Test 13 - Prevent saving without selecting a collection
test('disables saving when no collection is selected', async () => {
  mockSoundSpaceAPI();

  render(<App />);

  await searchForRain();

  expect(
    screen.getByRole('button', {
      name: 'Save to Collection'
    })
  ).toBeDisabled();

  expect(axios.post).not.toHaveBeenCalled();
});

// Test 14 - Retrieve and display saved collection sounds
test('displays sounds saved inside a collection', async () => {
  mockSoundSpaceAPI();

  render(<App />);

  await openNatureCollection();

  expect(
    screen.getByText('Rain in the Forest.wav')
  ).toBeInTheDocument();

  expect(
    screen.getByText('1 saved sounds')
  ).toBeInTheDocument();

  expect(axios.get).toHaveBeenCalledWith(
    '/api/collections/1/sounds'
  );
});

// Test 15 - Remove a sound from a collection
test('removes a saved sound from a collection', async () => {
  mockSoundSpaceAPI();

  axios.delete.mockResolvedValue({
    data: {
      message: 'Sound removed successfully'
    }
  });

  jest.spyOn(window, 'confirm').mockReturnValue(true);

  render(<App />);

  await openNatureCollection();

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Remove Sound'
    })
  );

  await waitFor(() => {
    expect(axios.delete).toHaveBeenCalledWith(
      '/api/collections/1/sounds/10'
    );

    expect(
      screen.queryByText('Rain in the Forest.wav')
    ).not.toBeInTheDocument();
  });

  expect(
    screen.getByText('No saved sounds yet')
  ).toBeInTheDocument();
});

// Test 16 - Cancel removal of a saved sound
test('keeps a saved sound when removal is cancelled', async () => {
  mockSoundSpaceAPI();

  jest.spyOn(window, 'confirm').mockReturnValue(false);

  render(<App />);

  await openNatureCollection();

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Remove Sound'
    })
  );

  expect(axios.delete).not.toHaveBeenCalled();

  expect(
    screen.getByText('Rain in the Forest.wav')
  ).toBeInTheDocument();
});

// Test 17 - Handle failure when retrieving saved sounds
test('displays an error when saved sounds cannot be loaded', async () => {
  axios.get.mockImplementation((url) => {
    if (url === '/api/collections') {
      return Promise.resolve({
        data: [mockCollection]
      });
    }

    return Promise.reject(
      new Error('Network error')
    );
  });

  render(<App />);

  await screen.findByText('Nature Sounds');

  fireEvent.click(
    screen.getByRole('button', {
      name: 'View sounds in Nature Sounds'
    })
  );

  expect(
    await screen.findByText('Unable to load saved sounds.')
  ).toBeInTheDocument();
});
