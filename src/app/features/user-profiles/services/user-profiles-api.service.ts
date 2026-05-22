import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from '../../../core/http/api-base.service';
import { NoContent } from '../../../core/http/no-content.type';
import { ApiUrls } from '../../../core/navigation/api-urls';
import { buildApiUrl } from '../../../core/navigation/url.utils';
import { SlugAvailabilityResponse } from '../pages/update/slug-availability.response';
import { UpdateRequest } from '../pages/update/update.request';

@Injectable({
  providedIn: 'root',
})
export class UserProfilesApiService extends ApiBaseService {
  /** Update or create a user's profile. */
  update(request: UpdateRequest): Observable<NoContent> {
    const endpoint = buildApiUrl(ApiUrls.userProfiles.update);

    return this.put<UpdateRequest, NoContent>(request, endpoint);
  }

  /** Get a slug availability. */
  slugAvailability(slug: string): Observable<SlugAvailabilityResponse> {
    const endpoint = buildApiUrl(ApiUrls.userProfiles.slugAvailability, { slug });

    return this.get<SlugAvailabilityResponse>(endpoint);
  }
}
