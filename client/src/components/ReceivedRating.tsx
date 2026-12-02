import { Star } from 'lucide-react';
import type { RatingItem } from '../types';

interface ReceivedRatingProps {
  label: string;
  rating: RatingItem;
}

export function ReceivedRating({ label, rating }: ReceivedRatingProps) {
  const comment = rating.comment?.trim();
  return (
    <div className="stack-sm">
      <span className="row-wrap">
        <Star size={14} aria-hidden="true" fill="currentColor" />
        {label}
      </span>
      {comment && <p className="helper-text">«{comment}»</p>}
    </div>
  );
}
