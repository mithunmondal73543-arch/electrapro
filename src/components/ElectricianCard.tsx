import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ElectricianProfile, ElectricianReview, ElectricianVerificationStatus } from '../types/index.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { getLanguageMetadata } from '../i18n/languages.ts';
import { getElectricianReviews, submitElectricianReview } from '../services/electricianService.ts';
import { buildCallHref, buildWhatsAppHref, formatDistanceKm } from '../utils/geolocation.ts';
import { cn, formatRelativeTimestamp } from '../utils/formatters.ts';

interface ElectricianCardProps {
  electrician: ElectricianProfile;
  distanceKm?: number | null;
  isAdminView?: boolean;
  onAdminVerifyChange?: (electricianId: string, status: ElectricianVerificationStatus) => Promise<void>;
  onReviewSubmitted?: () => Promise<void> | void;
}

export function ElectricianCard({
  electrician,
  distanceKm = null,
  isAdminView = false,
  onAdminVerifyChange,
  onReviewSubmitted,
}: ElectricianCardProps) {
  const { t, i18n } = useTranslation();
  const { user, signInWithGoogle } = useAuth();
  const langMeta = getLanguageMetadata(i18n.language);

  const [photoFailed, setPhotoFailed] = useState(false);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviews, setReviews] = useState<ElectricianReview[]>([]);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [updatingVerify, setUpdatingVerify] = useState(false);

  const callHref = buildCallHref(electrician.phone);
  const whatsappHref = electrician.whatsappNumber
    ? buildWhatsAppHref(
        electrician.whatsappNumber,
        t('electricianFinder.whatsappPrefill', { name: electrician.displayName })
      )
    : null;

  const isSelf = Boolean(user && user.uid === electrician.ownerUid);

  const loadReviews = async () => {
    setReviewsLoading(true);
    setReviewError(null);
    try {
      const data = await getElectricianReviews(electrician.id);
      setReviews(data);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : t('electricianFinder.reviewsLoadError')
      );
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleToggleReviews = () => {
    const next = !reviewsOpen;
    setReviewsOpen(next);
    if (next && reviews.length === 0) {
      void loadReviews();
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setSubmitMessage(null);

    if (!user) {
      await signInWithGoogle();
      return;
    }

    setSubmittingReview(true);
    try {
      await submitElectricianReview(electrician.id, ratingInput, commentInput);
      setCommentInput('');
      setSubmitMessage(t('electricianFinder.reviewSubmitted'));
      await loadReviews();
      if (onReviewSubmitted) {
        await onReviewSubmitted();
      }
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : t('electricianFinder.reviewError'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAdminStatus = async (status: ElectricianVerificationStatus) => {
    if (!onAdminVerifyChange) return;
    setUpdatingVerify(true);
    try {
      await onAdminVerifyChange(electrician.id, status);
    } finally {
      setUpdatingVerify(false);
    }
  };

  const availabilityLabel =
    electrician.availabilityStatus === 'available'
      ? t('electricianFinder.availability.available')
      : electrician.availabilityStatus === 'busy'
        ? t('electricianFinder.availability.busy')
        : t('electricianFinder.availability.offline');

  const availabilityTextTone =
    electrician.availabilityStatus === 'available'
      ? 'text-emerald-700 dark:text-emerald-400'
      : electrician.availabilityStatus === 'busy'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-slate-500 dark:text-slate-400';

  const verificationLabel =
    electrician.verificationStatus === 'verified'
      ? t('electricianFinder.verification.verified')
      : electrician.verificationStatus === 'pending_review'
        ? t('electricianFinder.verification.pending')
        : t('electricianFinder.verification.unverified');

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#0F172A]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        {/* Profile Identity */}
        <div className="flex items-start gap-3.5 min-w-0">
          {electrician.photoUrl && !photoFailed ? (
            <img
              src={electrician.photoUrl}
              alt={electrician.displayName}
              referrerPolicy="no-referrer"
              onError={() => setPhotoFailed(true)}
              className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-[#1E3A8A] dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                {electrician.displayName}
              </h3>
              {electrician.businessName && (
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  · {electrician.businessName}
                </span>
              )}
            </div>

            {/* Clean unboxed metadata row */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-medium',
                  electrician.verificationStatus === 'verified'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                {electrician.verificationStatus === 'verified' ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {verificationLabel}
              </span>

              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>

              <span className={cn('inline-flex items-center gap-1 font-medium', availabilityTextTone)}>
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {availabilityLabel}
              </span>

              {typeof distanceKm === 'number' && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="font-mono font-semibold text-[#1E3A8A] dark:text-blue-400 tabular-nums">
                    {t('electricianFinder.distanceAway', {
                      distance: formatDistanceKm(distanceKm, langMeta.intlLocale),
                    })}
                  </span>
                </>
              )}
            </div>

            {/* Location & Phone */}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>
                  {electrician.serviceArea}, {electrician.city}
                  {electrician.pinCode ? ` (${electrician.pinCode})` : ''}
                </span>
              </span>
              <span dir="ltr" className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                {electrician.phone}
              </span>
            </div>
          </div>
        </div>

        {/* Genuine Ratings Summary */}
        <div className="shrink-0 text-start sm:text-end">
          {electrician.reviewCount > 0 && electrician.averageRating !== null ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
              <span className="font-mono tabular-nums">{electrician.averageRating.toFixed(1)}</span>
              <span className="font-normal text-slate-500 dark:text-slate-400">
                ({t('electricianFinder.reviewCountLabel', { count: electrician.reviewCount })})
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('electricianFinder.noReviewsYet')}
            </div>
          )}
          {electrician.updatedAt && (
            <div className="mt-1 font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
              {t('electricianFinder.updatedLabel', {
                time: formatRelativeTimestamp(electrician.updatedAt, langMeta.intlLocale),
              })}
            </div>
          )}
        </div>
      </div>

      {/* Skills & Bio */}
      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
        {electrician.skills.length > 0 && (
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">
              {t('electricianFinder.skillsLabel')}:{' '}
            </span>
            <span>{electrician.skills.join(' · ')}</span>
          </div>
        )}
        {electrician.bio && (
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {electrician.bio}
          </p>
        )}
      </div>

      {/* Large Touch-Friendly Contact Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {callHref && (
          <a
            href={callHref}
            className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('electricianFinder.callNow')}</span>
          </a>
        )}

        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('electricianFinder.whatsappContact')}</span>
          </a>
        )}

        <button
          type="button"
          onClick={handleToggleReviews}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {reviewsOpen
              ? t('electricianFinder.hideReviews')
              : t('electricianFinder.reviewsAction')}
          </span>
        </button>

        {isAdminView && onAdminVerifyChange && (
          <div className="flex flex-wrap items-center gap-2 ms-auto">
            {electrician.verificationStatus !== 'verified' ? (
              <button
                type="button"
                disabled={updatingVerify}
                onClick={() => void handleAdminStatus('verified')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('electricianFinder.adminApprove')}
              </button>
            ) : (
              <button
                type="button"
                disabled={updatingVerify}
                onClick={() => void handleAdminStatus('unverified')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {t('electricianFinder.adminRevoke')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Expandable Genuine Customer Reviews Section */}
      {reviewsOpen && (
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800 space-y-4">
          {reviewsLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t('common.loading')}</span>
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('electricianFinder.noReviewsYet')}
            </p>
          ) : (
            <ul className="space-y-3">
              {reviews.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {rev.authorName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                      {rev.rating}/5
                    </span>
                  </div>
                  {rev.comment && (
                    <p className="mt-1.5 text-slate-700 dark:text-slate-300">{rev.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {reviewError && (
            <p className="text-xs text-red-700 dark:text-red-400">{reviewError}</p>
          )}
          {submitMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{submitMessage}</p>
          )}

          {!isSelf && (
            <form onSubmit={(e) => void handleSubmitReview(e)} className="space-y-2.5 pt-1">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {user
                  ? t('electricianFinder.leaveReviewTitle')
                  : t('electricianFinder.signInToReview')}
              </div>

              {user ? (
                <>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingInput(star)}
                        aria-label={`${star} / 5`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={cn(
                            'h-5 w-5',
                            star <= ratingInput
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder={t('electricianFinder.reviewCommentPlaceholder')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                  >
                    {submittingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    {t('electricianFinder.submitReviewBtn')}
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  {t('electricianFinder.signInGoogleBtn')}
                </button>
              )}
            </form>
          )}
        </div>
      )}
    </article>
  );
}
