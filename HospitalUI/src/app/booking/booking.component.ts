import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';

interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
}

interface DayAvailability {
  date: string;      // YYYY-MM-DD (Sri Lanka date)
  remaining: number;
}

interface Availability {
  fee: number;
  dailyLimit: number;
  bank: BankDetails;
  days: DayAvailability[];
}

interface BookingResult {
  reference: string;
  date: string;
  token: number;
  status: string;
}

const MAX_UPLOAD_BYTES = 1_500_000;
const MAX_IMAGE_SIDE = 1600;

@Component({
  selector: 'app-booking',
  templateUrl: './booking.component.html'
})
export class BookingComponent implements OnInit {
  readonly hospitalPhone = '0770423696';

  availability: Availability | null = null;
  loadState: 'loading' | 'ready' | 'unavailable' = 'loading';

  selectedDate = '';
  name = '';
  phone = '';
  age = '';
  reason = '';
  slipFile: File | null = null;
  slipPreviewUrl = '';

  isSubmitting = false;
  errorMessage = '';
  result: BookingResult | null = null;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadAvailability();
  }

  loadAvailability() {
    this.loadState = 'loading';
    this.http.get<Availability>(`${environment.bookingApiUrl}/availability`).subscribe(
      (data) => {
        this.availability = data;
        this.loadState = data && Array.isArray(data.days) ? 'ready' : 'unavailable';
        if (this.selectedDate && !data.days.some(d => d.date === this.selectedDate && d.remaining > 0)) {
          this.selectedDate = '';
        }
      },
      () => (this.loadState = 'unavailable')
    );
  }

  selectDate(day: DayAvailability) {
    if (day.remaining > 0) {
      this.selectedDate = day.date;
      this.errorMessage = '';
    }
  }

  onSlipChosen(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    this.clearSlipPreview();
    this.slipFile = file || null;
    if (file && file.type.startsWith('image/')) {
      this.slipPreviewUrl = URL.createObjectURL(file);
    }
  }

  get canSubmit(): boolean {
    return !!(this.selectedDate && this.name.trim() && this.phone.trim() && this.slipFile) && !this.isSubmitting;
  }

  async submit() {
    if (!this.canSubmit || !this.slipFile) return;
    this.errorMessage = '';
    this.isSubmitting = true;

    let slip: Blob;
    try {
      slip = await this.prepareSlip(this.slipFile);
    } catch (e) {
      this.errorMessage = (e as Error).message;
      this.isSubmitting = false;
      return;
    }

    const form = new FormData();
    form.append('date', this.selectedDate);
    form.append('name', this.name.trim());
    form.append('phone', this.phone.trim());
    form.append('age', String(this.age ?? '').trim());
    form.append('reason', this.reason.trim());
    form.append('slip', slip, slip.type === 'application/pdf' ? 'slip.pdf' : 'slip.jpg');

    this.http.post<BookingResult>(`${environment.bookingApiUrl}/bookings`, form).subscribe(
      (res) => {
        this.result = res;
        this.isSubmitting = false;
        this.clearSlipPreview();
      },
      (err: HttpErrorResponse) => {
        this.isSubmitting = false;
        this.errorMessage = (err.error && err.error.error) ||
          `Booking could not be sent. Please check your internet connection or call ${this.hospitalPhone}.`;
        if (err.status === 409) this.loadAvailability(); // date became full or already booked
      }
    );
  }

  startNewBooking() {
    this.result = null;
    this.selectedDate = '';
    this.name = this.phone = this.age = this.reason = '';
    this.slipFile = null;
    this.loadAvailability();
  }

  /** Shrink phone photos so uploads are fast and fit the 1.5 MB limit. PDFs are sent as they are. */
  private async prepareSlip(file: File): Promise<Blob> {
    const tooBig = new Error('The slip file is too large. Please upload a photo or a PDF under 1.5 MB.');
    if (file.type === 'application/pdf') {
      if (file.size > MAX_UPLOAD_BYTES) throw tooBig;
      return file;
    }
    if (!file.type.startsWith('image/')) {
      throw new Error('Please upload a photo or screenshot of the slip, or a PDF.');
    }
    try {
      const img = await this.loadImage(file);
      const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
      if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
    } catch {
      // The browser could not read this image format; fall back to the original file.
    }
    if (file.size > MAX_UPLOAD_BYTES) throw tooBig;
    return file;
  }

  private loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable image')); };
      img.src = url;
    });
  }

  private clearSlipPreview() {
    if (this.slipPreviewUrl) URL.revokeObjectURL(this.slipPreviewUrl);
    this.slipPreviewUrl = '';
  }
}
