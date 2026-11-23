export type UserRole = 'customer' | 'professional' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name_ar: string;
  icon_name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name_ar: string;
  is_active: boolean;
  sort_order: number;
}

export interface Governorate {
  id: string;
  slug: string;
  name_ar: string;
  is_active: boolean;
  sort_order: number;
}

export interface City {
  id: string;
  governorate_id: string;
  name_ar: string;
  is_active: boolean;
}

export interface Neighborhood {
  id: string;
  city_id: string;
  name_ar: string;
  is_active: boolean;
}

export interface ProfessionalService {
  id: string;
  professional_id: string;
  category_id: string;
  subcategory_id: string | null;
}

export interface ProfessionalServiceArea {
  id: string;
  professional_id: string;
  governorate_id: string;
  city_id: string | null;
  neighborhood_id: string | null;
}

export interface PortfolioImage {
  id: string;
  professional_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

export interface ServiceRequest {
  id: string;
  customer_id: string;
  category_id: string;
  subcategory_id: string | null;
  title: string;
  description: string;
  governorate_id: string;
  city_id: string | null;
  neighborhood_id: string | null;
  address_detail: string | null;
  urgency: 'normal' | 'urgent';
  preferred_date: string | null;
  status: 'open' | 'accepted' | 'completed' | 'cancelled';
  accepted_offer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface RequestImage {
  id: string;
  request_id: string;
  image_url: string;
  created_at: string;
}

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface Offer {
  id: string;
  request_id: string;
  professional_id: string;
  price: number;
  estimated_duration: string;
  description: string;
  status: OfferStatus;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  request_id: string;
  customer_id: string;
  professional_id: string;
  rating: number;
  review_text: string;
  is_visible: boolean;
  created_at: string;
}

export interface VerificationRequest {
  id: string;
  professional_id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  reviewed_by: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: 'professional' | 'request' | 'offer' | 'review';
  target_id: string;
  reason: string;
  details: string | null;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
  resolved_at: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface CategoryWithSubcategories extends Category {
  subcategories: Subcategory[];
}

export interface GeographyData {
  governorates: Governorate[];
  cities: City[];
  neighborhoods: Neighborhood[];
}

export interface ProfessionalSearchResult {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  category_names: string[];
  area_names: string[];
  avg_rating: number;
  review_count: number;
}

export interface PortfolioItem {
  id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

export interface ProfessionalReview {
  id: string;
  rating: number;
  review_text: string;
  created_at: string;
  customer_first_name: string;
}

export interface RequestOffer {
  id: string;
  professional_id: string;
  professional_name: string | null;
  avatar_url: string | null;
  avg_rating: number;
  review_count: number;
  price: number;
  estimated_duration: string;
  description: string;
  status: OfferStatus;
  created_at: string;
}

export interface ContactDetails {
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
}

export type AgreementStage =
  | 'awaiting_agreement'
  | 'agreement_confirmed'
  | 'in_progress'
  | 'completed_awaiting_confirmation'
  | 'completed_confirmed'
  | 'cancelled'
  | 'agreement_not_reached';

export interface ServiceAgreement {
  id: string;
  request_id: string;
  offer_id: string;
  customer_id: string;
  professional_id: string;
  stage: AgreementStage;
  agreed_price: number | null;
  expected_service_date: string | null;
  agreement_recorded_at: string | null;
  customer_confirmed_at: string | null;
  dispute_note: string | null;
  professional_completed_at: string | null;
  customer_completed_confirmed_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type AgreementEventType =
  | 'agreement_recorded'
  | 'agreement_confirmed'
  | 'agreement_disputed'
  | 'agreement_not_reached'
  | 'service_started'
  | 'service_completed'
  | 'service_completion_confirmed'
  | 'service_cancelled';

export interface AgreementEvent {
  id: string;
  agreement_id: string;
  actor_id: string;
  event_type: AgreementEventType;
  details: { note?: string; price?: number | null; service_date?: string | null };
  created_at: string;
}

export interface AdminOverview {
  total_requests: number;
  requests_with_offers: number;
  agreements_confirmed_by_both: number;
  in_progress: number;
  completed_awaiting_confirmation: number;
  completed_confirmed: number;
  cancelled_requests: number;
  agreements_not_reached: number;
  average_agreed_price: number | null;
  top_categories: Array<{ name: string; count: number }>;
}

export interface AdminRequestRow {
  request_id: string;
  title: string;
  category_name: string | null;
  request_status: ServiceRequest['status'];
  agreement_stage: AgreementStage | null;
  customer_name: string | null;
  professional_name: string | null;
  agreed_price: number | null;
  expected_service_date: string | null;
  agreement_recorded_at: string | null;
  customer_confirmed_at: string | null;
  professional_completed_at: string | null;
  customer_completed_confirmed_at: string | null;
  dispute_note: string | null;
  offer_count: number;
  created_at: string;
}
