import { calculateDistance } from './distance'

// Registrasi akun
export interface RegistrationInput {
  name: string
  email: string
  password: string
}

export function validateRegistration(data: RegistrationInput): { isValid: boolean; error?: string } {
  if (data.name.trim().length < 1 || data.name.length > 50) {
    return { isValid: false, error: 'Nama lengkap harus antara 1 sampai 50 karakter.' }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(data.email)) {
    return { isValid: false, error: 'Format email tidak valid.' }
  }

  if (data.password.length < 6 || data.password.length > 8) {
    return { isValid: false, error: 'Password harus antara 6 sampai 8 karakter.' }
  }

  return { isValid: true }
}

// Login & penentuan redirect peran
export function validateLogin(email: string, password: string): { isValid: boolean; error?: string } {
  if (!email || !email.trim()) {
    return { isValid: false, error: 'Email wajib diisi.' }
  }
  if (!password) {
    return { isValid: false, error: 'Password wajib diisi.' }
  }
  return { isValid: true }
}

export function determineRoleRedirect(role: 'penyewa' | 'penyedia'): string {
  if (role === 'penyedia') {
    return '/dashboard?role=penyedia'
  }
  return '/dashboard'
}

// Reset password
export function validatePasswordReset(newPassword: string, confirmPassword: string): { isValid: boolean; error?: string } {
  if (newPassword !== confirmPassword) {
    return { isValid: false, error: 'Password baru dan konfirmasi password tidak cocok!' }
  }
  if (newPassword.length < 6 || newPassword.length > 8) {
    return { isValid: false, error: 'Password baru harus antara 6 sampai 8 karakter!' }
  }
  return { isValid: true }
}

// Keranjang belanja
export interface CartItemData {
  id: string
  itemId: string
  quantity: number
  pricePerDay: number
}

export function validateQuantityUpdate(currentQty: number, change: number, maxStock: number): { isValid: boolean; newQty: number } {
  const newQty = currentQty + change
  if (newQty < 1 || newQty > maxStock) {
    return { isValid: false, newQty: currentQty }
  }
  return { isValid: true, newQty }
}

export function calculateCartSubtotal(items: CartItemData[]): number {
  return items.reduce((total, item) => total + (item.pricePerDay * item.quantity), 0)
}

// Checkout & penjadwalan sewa
export function calculateDays(startDate?: string, endDate?: string): number {
  if (!startDate || !endDate) return 0
  const start = new Date(startDate)
  const end = new Date(endDate)
  const diffTime = Math.abs(end.getTime() - start.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays > 0 ? diffDays : 1
}

export function calculateGrandTotal(totalPricePerDay: number, totalDays: number): number {
  const effectiveDays = totalDays > 0 ? totalDays : 1
  return totalPricePerDay * effectiveDays
}

export function validateRentalDuration(totalDays: number): { isValid: boolean; error?: string } {
  if (totalDays < 1 || totalDays > 30) {
    return { isValid: false, error: 'Durasi sewa minimal 1 hari dan maksimal 30 hari.' }
  }
  return { isValid: true }
}

export function processRentalCheckout(
  checkoutData: { userId: string; items: CartItemData[]; totalDays: number; isGuaranteeChecked: boolean },
  paymentGatewayMock: (payload: any) => boolean
): { success: boolean; message: string } {
  if (!checkoutData.userId || checkoutData.items.length === 0 || !checkoutData.isGuaranteeChecked) {
    return { success: false, message: 'Data checkout belum lengkap atau jaminan belum disetujui.' }
  }

  const durationCheck = validateRentalDuration(checkoutData.totalDays)
  if (!durationCheck.isValid) {
    return { success: false, message: durationCheck.error! }
  }

  const isPaid = paymentGatewayMock({
    userId: checkoutData.userId,
    amount: calculateGrandTotal(calculateCartSubtotal(checkoutData.items), checkoutData.totalDays),
  })

  if (isPaid) {
    return { success: true, message: 'Transaksi sewa berhasil diproses.' }
  }
  return { success: false, message: 'Pembayaran gagal diproses oleh gateway.' }
}

// Filter pencarian katalog
export interface CatalogItem {
  id: string
  name: string
  category: string
  distance?: number | null
}

export function filterCatalogItems(
  items: CatalogItem[],
  query: string,
  category: string,
  useLocationFilter: boolean
): CatalogItem[] {
  return items.filter(item => {
    const matchName = item.name.toLowerCase().includes(query.toLowerCase())
    const matchCategory = category === 'Semua' || item.category === category
    const matchLocation = useLocationFilter ? (item.distance !== null && item.distance !== undefined && item.distance <= 10) : true
    return matchName && matchCategory && matchLocation
  })
}

// Checklist perlengkapan pendakian
export interface ChecklistItem {
  id: string
  name: string
  category: string
  checked: boolean
}

export function calculateChecklistProgress(items: ChecklistItem[]): {
  totalItems: number
  checkedItems: number
  progress: number
  isReady: boolean
  motivationMessage: string
} {
  const totalItems = items.length
  if (totalItems === 0) {
    return {
      totalItems: 0,
      checkedItems: 0,
      progress: 0,
      isReady: false,
      motivationMessage: 'Daftar checklist kosong.',
    }
  }

  const checkedItems = items.filter(i => i.checked).length
  const progress = Math.round((checkedItems / totalItems) * 100)
  const isReady = progress === 100

  return {
    totalItems,
    checkedItems,
    progress,
    isReady,
    motivationMessage: isReady
      ? 'Semua perlengkapan siap! Semangat mendaki!'
      : 'Perlengkapan belum lengkap, pastikan cek kembali sebelum berangkat.',
  }
}

// Validasi rating dan komentar ulasan
export function validateReview(rating: number, comment: string): { isValid: boolean; error?: string } {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { isValid: false, error: 'Rating harus berupa angka bulat antara 1 sampai 5 bintang.' }
  }
  if (comment.trim().length < 1 || comment.length > 150) {
    return { isValid: false, error: 'Komentar ulasan harus antara 1 sampai 150 karakter.' }
  }
  return { isValid: true }
}
