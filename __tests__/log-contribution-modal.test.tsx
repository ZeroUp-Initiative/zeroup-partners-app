import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { LogContributionModal } from '@/components/contributions/log-contribution-modal'

// Mock Firebase
jest.mock('@/lib/firebase/client', () => ({
  db: {},
  auth: {},
  default: null,
}))

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: React.PropsWithChildren<unknown>) => <>{children}</>,
}))

// Mock useAuth
jest.mock('@/contexts/auth-context', () => ({
  useAuth: () => ({
    user: {
      uid: 'test-user-id',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
    },
  }),
}))

// Mock Firestore
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(() => Promise.resolve({ docs: [] })),
  addDoc: jest.fn(() => Promise.resolve({ id: 'new-doc-id' })),
}))

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    success: jest.fn(),
    error: jest.fn(),
  },
}))

// Mock image-upload
jest.mock('@/lib/image-upload', () => ({
  uploadImage: jest.fn(),
  validateImageFile: jest.fn(() => ({ valid: true })),
}))

describe('LogContributionModal', () => {
  const mockOnSuccess = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        configured: true,
        accountNumber: '0219230107',
        bankName: 'GT Bank',
        accountName: 'PACSDA',
        bankDetails: 'Pan African Centre for Social Development and Accountability',
      }),
    })) as jest.Mock
  })

  it('renders with a trigger button', () => {
    render(
      <LogContributionModal onSuccess={mockOnSuccess}>
        <button>Open Modal</button>
      </LogContributionModal>
    )
    
    expect(screen.getByText('Open Modal')).toBeInTheDocument()
  })

  it('opens modal when trigger is clicked', async () => {
    render(
      <LogContributionModal onSuccess={mockOnSuccess}>
        <button>Open Modal</button>
      </LogContributionModal>
    )
    
    fireEvent.click(screen.getByText('Open Modal'))
    
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Partner now' })).toBeInTheDocument()
    })
  })

  it('displays bank account information when opened', async () => {
    render(
      <LogContributionModal onSuccess={mockOnSuccess}>
        <button>Open Modal</button>
      </LogContributionModal>
    )
    
    fireEvent.click(screen.getByText('Open Modal'))
    
    await waitFor(() => {
      expect(screen.getByText(/0219230107/)).toBeInTheDocument()
      expect(screen.getByText(/PACSDA/i)).toBeInTheDocument()
    })
  })

  it('asks for an amount when another amount is chosen', async () => {
    render(
      <LogContributionModal onSuccess={mockOnSuccess}>
        <button>Open Modal</button>
      </LogContributionModal>
    )
    
    fireEvent.click(screen.getByText('Open Modal'))
    
    await waitFor(() => {
      expect(screen.getByLabelText('Another amount')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByLabelText('Another amount'))
    expect(screen.getByLabelText('Amount in naira')).toBeInTheDocument()
  })
})
