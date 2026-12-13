import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import axios from 'axios';
import App from './App';

jest.mock('axios');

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
