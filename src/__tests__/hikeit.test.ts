import {
  validateRegistration,
  validateLogin,
  determineRoleRedirect,
  validatePasswordReset,
  validateQuantityUpdate,
  calculateCartSubtotal,
  calculateDays,
  calculateGrandTotal,
  validateRentalDuration,
  processRentalCheckout,
  filterCatalogItems,
  calculateChecklistProgress,
  validateReview,
  CartItemData,
  CatalogItem,
  ChecklistItem,
} from '../utils/hikeit-core'

describe('Pengujian Unit Fitur HikeIt', () => {

  describe('Registrasi', () => {
    test('berhasil dengan data kredensial valid', () => {
      // Arrange
      const inputData = {
        name: 'Dimas Setiawan',
        email: 'dimas@example.com',
        password: 'pass123',
      }

      // Act
      const result = validateRegistration(inputData)

      // Assert
      expect(result.isValid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    test('gagal jika nama kosong atau lebih dari 50 karakter', () => {
      expect(validateRegistration(
        { name: '', email: 'dimas@example.com', password: 'password' }).isValid).toBe(false)
      expect(validateRegistration(
        { name: 'A'.repeat(51), email: 'dimas@example.com', password: 'password' }).isValid).toBe(false)
    })

    test('gagal jika password kurang dari 6 karakter', () => {
      const inputData = {
        name: 'Dimas Setiawan',
        email: 'dimas@example.com',
        password: '12345',
      }

      const result = validateRegistration(inputData)

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Password harus antara 6 sampai 8 karakter.')
    })

    test('gagal jika format email tidak sesuai standar', () => {
      const inputData = {
        name: 'Dimas Setiawan',
        email: 'dimas-tanpa-domain',
        password: 'pass123',
      }

      const result = validateRegistration(inputData)

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Format email tidak valid.')
    })
  })

  describe('Login & Role Redirect', () => {
    test('berhasil validasi jika email dan password terisi', () => {
      const result = validateLogin('dimas@example.com', 'password')
      expect(result.isValid).toBe(true)
    })

    test('gagal validasi jika email atau password kosong', () => {
      expect(validateLogin('', 'password').isValid).toBe(false)
      expect(validateLogin('dimas@example.com', '').isValid).toBe(false)
    })

    test('mengarahkan ke dashboard yang sesuai peran', () => {
      expect(determineRoleRedirect('penyewa')).toBe('/dashboard')
      expect(determineRoleRedirect('penyedia')).toBe('/dashboard?role=penyedia')
    })
  })

  describe('Reset Password', () => {
    test('berhasil jika password baru dan konfirmasi cocok', () => {
      const result = validatePasswordReset('abc1234', 'abc1234')
      expect(result.isValid).toBe(true)
    })

    test('gagal jika konfirmasi password tidak cocok', () => {
      const result = validatePasswordReset('abc1234', 'beda123')
      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Password baru dan konfirmasi password tidak cocok!')
    })

    test('gagal jika panjang password melebihi 8 karakter', () => {
      const result = validatePasswordReset('123456789', '123456789')
      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Password baru harus antara 6 sampai 8 karakter!')
    })
  })

  describe('Keranjang Belanja (Test Double: Stub)', () => {
    test('memperbarui kuantitas jika masih dalam batas stok', () => {
      const result = validateQuantityUpdate(2, 1, 5)
      expect(result.isValid).toBe(true)
      expect(result.newQty).toBe(3)
    })

    test('menolak penambahan jika melebihi stok yang tersedia', () => {
      const result = validateQuantityUpdate(5, 1, 5)
      expect(result.isValid).toBe(false)
      expect(result.newQty).toBe(5)
    })

    test('menghitung total biaya sewa per hari dari data keranjang (stub)', () => {
      // Stub data keranjang tanpa perlu query ke database
      const cartStub: CartItemData[] = [
        { id: 'cart-1', itemId: 'item-tenda', quantity: 2, pricePerDay: 50000 },
        { id: 'cart-2', itemId: 'item-carrier', quantity: 1, pricePerDay: 35000 },
      ]

      const subtotal = calculateCartSubtotal(cartStub)

      // (2 * 50.000) + (1 * 35.000) = 135.000
      expect(subtotal).toBe(135000)
    })
  })

  describe('Checkout & Durasi Sewa (Test Double: Mock & Spy)', () => {
    test('menghitung durasi hari sewa dengan rentang tanggal yang valid', () => {
      const days = calculateDays('2026-11-20', '2026-11-23')
      expect(days).toBe(3)
      expect(calculateGrandTotal(50000, 0)).toBe(50000)
    })

    test('mengembalikan 1 hari jika tanggal sewa pada hari yang sama', () => {
      const days = calculateDays('2026-11-20', '2026-11-20')
      expect(days).toBe(1)
    })

    test('mengembalikan 0 jika tanggal belum diisi lengkap', () => {
      expect(calculateDays('', '2026-11-25')).toBe(0)
      expect(calculateDays('2026-11-20', undefined)).toBe(0)
    })

    test('memastikan Math.abs dipanggil saat perhitungan durasi sewa (spy)', () => {
      // Spy pemanggilan Math.abs tanpa mengubah implementasi aslinya
      const mathAbsSpy = jest.spyOn(Math, 'abs')

      calculateDays('2026-11-20', '2026-11-22')

      expect(mathAbsSpy).toHaveBeenCalled()
      mathAbsSpy.mockRestore()
    })

    test('memproses checkout dan memanggil payment gateway (mock)', () => {
      // Mock payment gateway untuk memverifikasi pemanggilan fungsi
      const mockPaymentGateway = jest.fn().mockImplementation((payload) => {
        return payload.amount > 0
      })

      const checkoutPayload = {
        userId: 'user-dimas-123',
        items: [
          { id: 'c1', itemId: 'item-sb', quantity: 2, pricePerDay: 25000 }
        ],
        totalDays: 2,
        isGuaranteeChecked: true,
      }

      const response = processRentalCheckout(checkoutPayload, mockPaymentGateway)

      expect(mockPaymentGateway).toHaveBeenCalledTimes(1)
      expect(mockPaymentGateway).toHaveBeenCalledWith({
        userId: 'user-dimas-123',
        amount: 100000,
      })
      expect(response.success).toBe(true)
      expect(response.message).toBe('Transaksi sewa berhasil diproses.')
    })

    test('menolak checkout jika kelengkapan data atau persetujuan jaminan belum terpenuhi', () => {
      const mockGw = jest.fn()
      const res1 = processRentalCheckout(
        { userId: '', items: [{ id: '1', itemId: 'a', quantity: 1, pricePerDay: 10000 }], totalDays: 1, isGuaranteeChecked: true }, mockGw)
      const res2 = processRentalCheckout(
        { userId: 'u1', items: [], totalDays: 1, isGuaranteeChecked: true }, mockGw)
      const res3 = processRentalCheckout(
        { userId: 'u1', items: [{ id: '1', itemId: 'a', quantity: 1, pricePerDay: 10000 }], totalDays: 1, isGuaranteeChecked: false }, mockGw)

      expect(res1.success).toBe(false)
      expect(res2.success).toBe(false)
      expect(res3.success).toBe(false)
      expect(mockGw).not.toHaveBeenCalled()
    })

    test('mengembalikan respon gagal jika gateway menolak pembayaran', () => {
      const mockFailedGw = jest.fn().mockReturnValue(false)
      const payload = {
        userId: 'u1',
        items: [{ id: '1', itemId: 'a', quantity: 1, pricePerDay: 10000 }],
        totalDays: 1,
        isGuaranteeChecked: true,
      }

      const res = processRentalCheckout(payload, mockFailedGw)

      expect(res.success).toBe(false)
      expect(res.message).toBe('Pembayaran gagal diproses oleh gateway.')
    })

    test('menolak checkout jika durasi sewa melebihi batas 30 hari', () => {
      const dummyMock = jest.fn()
      const checkoutPayload = {
        userId: 'user-dimas-123',
        items: [{ id: 'c1', itemId: 'item-sb', quantity: 1, pricePerDay: 25000 }],
        totalDays: 35,
        isGuaranteeChecked: true,
      }

      const response = processRentalCheckout(checkoutPayload, dummyMock)

      expect(dummyMock).not.toHaveBeenCalled()
      expect(response.success).toBe(false)
      expect(response.message).toBe('Durasi sewa minimal 1 hari dan maksimal 30 hari.')
    })
  })

  describe('Pencarian & Filter Katalog', () => {
    // Stub daftar item katalog
    const catalogStub: CatalogItem[] = [
      { id: '1', name: 'Tenda Dome Arpenaz', category: 'Tenda', distance: 3.5 },
      { id: '2', name: 'Carrier Eiger 60L', category: 'Carrier', distance: 8.2 },
      { id: '3', name: 'Kompor Ultralight', category: 'Alat Masak', distance: 15.0 },
    ]

    test('mencari barang berdasarkan kata kunci nama', () => {
      const result = filterCatalogItems(catalogStub, 'Dome', 'Semua', false)
      expect(result).toHaveLength(1)
      expect(result[0].name).toContain('Tenda Dome')
    })

    test('memfilter barang berdasarkan kategori', () => {
      const result = filterCatalogItems(catalogStub, '', 'Carrier', false)
      expect(result).toHaveLength(1)
      expect(result[0].category).toBe('Carrier')
    })

    test('memfilter barang dalam radius maksimal 10 km', () => {
      const result = filterCatalogItems(catalogStub, '', 'Semua', true)
      expect(result).toHaveLength(2)
      expect(result.some(item => item.name === 'Kompor Ultralight')).toBe(false)
    })
  })

  describe('Checklist Perlengkapan', () => {
    test('menghitung persentase kesiapan sebagian (50%)', () => {
      const checklistStub: ChecklistItem[] = [
        { id: '1', name: 'Tenda', category: 'Camp', checked: true },
        { id: '2', name: 'Matras', category: 'Pribadi', checked: false },
      ]

      const progressResult = calculateChecklistProgress(checklistStub)

      expect(progressResult.progress).toBe(50)
      expect(progressResult.isReady).toBe(false)
      expect(progressResult.motivationMessage).toContain('belum lengkap')
    })

    test('menampilkan status siap jika semua item tercentang (100%)', () => {
      const checklistStub: ChecklistItem[] = [
        { id: '1', name: 'Tenda', category: 'Camp', checked: true },
        { id: '2', name: 'Matras', category: 'Pribadi', checked: true },
      ]

      const progressResult = calculateChecklistProgress(checklistStub)

      expect(progressResult.progress).toBe(100)
      expect(progressResult.isReady).toBe(true)
      expect(progressResult.motivationMessage).toBe('Semua perlengkapan siap! Semangat mendaki!')
    })

    test('menangani kondisi jika daftar checklist kosong', () => {
      const result = calculateChecklistProgress([])
      expect(result.progress).toBe(0)
      expect(result.totalItems).toBe(0)
    })
  })

  describe('Rating Bintang & Ulasan', () => {
    test('validasi berhasil dengan skor rating 1-5 dan komentar yang sesuai', () => {
      const result = validateReview(5, 'Tenda bersih dan pasak lengkap.')
      expect(result.isValid).toBe(true)
    })

    test('menolak rating jika bernilai kurang dari 1', () => {
      const result = validateReview(0, 'Kurang bagus')
      expect(result.isValid).toBe(false)
      expect(result.error).toContain('antara 1 sampai 5 bintang')
    })

    test('menolak rating jika bernilai lebih dari 5', () => {
      const result = validateReview(6, 'Bagus sekali')
      expect(result.isValid).toBe(false)
      expect(result.error).toContain('antara 1 sampai 5 bintang')
    })

    test('menolak ulasan jika komentar melebihi 150 karakter', () => {
      const result = validateReview(4, 'A'.repeat(151))
      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Komentar ulasan harus antara 1 sampai 150 karakter.')
    })
  })
})
