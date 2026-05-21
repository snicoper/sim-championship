import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { SiteUrls } from '../../../../core/navigation/site-urls';
import { CurrentProfileStateService } from '../../../../core/states/current-profile/current-profile-state.service';
import { slugify } from '../../../../core/utils/string.utils';
import { BreadcrumbItem } from '../../../../layout/breadcrumb/breadcrumb-item.model';
import { PageHeader } from '../../../../layout/page-header/page-header';
import { PageLayout } from '../../../../layout/page-layout/page-layout';
import { BtnLoading } from '../../../../shared/components/buttons/btn-loading/btn-loading';
import { NonFieldErrors } from '../../../../shared/forms/errors/non-field-errors/non-field-errors';
import { FormIconPosition } from '../../../../shared/forms/form-icon-position.enum';
import { FormState } from '../../../../shared/forms/form-state.model';
import { createFormState, resetFormState } from '../../../../shared/forms/form-utils';
import { CountrySelect } from '../../../../shared/forms/inputs/country-select/country-select';
import { FormInput } from '../../../../shared/forms/inputs/form-input/form-input';
import { FormInputType } from '../../../../shared/forms/inputs/form-input/form-input.type';
import { slugValidator } from '../../../../shared/forms/validators/slug-validator';
import { UserProfilesApiService } from '../../services/user-profiles-api.service';
import { UpdateRequest } from './update.request';

@Component({
  selector: 'vrm-update',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    PageLayout,
    PageHeader,
    NonFieldErrors,
    FormInput,
    CountrySelect,
    BtnLoading,
  ],
  templateUrl: './update.html',
  styleUrl: './update.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Update implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userProfilesApiService = inject(UserProfilesApiService);
  private readonly currentProfileStateService = inject(CurrentProfileStateService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly profile = this.currentProfileStateService.state.profile;

  protected readonly formState: FormState = createFormState(this.fb.nonNullable.group({}));
  protected readonly formInputTypes = FormInputType;
  protected readonly iconPositions = FormIconPosition;
  protected readonly siteUrls = SiteUrls;
  protected readonly breadcrumbItems = this.buildBreadcrumbItems();

  ngOnInit(): void {
    this.buildForm();
  }

  protected handleSubmit(): void {
    this.formState.isSubmitted.set(true);

    if (this.formState.form.invalid) {
      this.formState.form.markAllAsTouched();

      return;
    }

    this.formState.isLoading.set(true);
    const updateRequest: UpdateRequest = this.formState.form.getRawValue();

    this.userProfilesApiService
      .update(updateRequest)
      .pipe(
        switchMap(() => this.currentProfileStateService.load()),
        finalize(() => this.formState.isLoading.set(false)),
      )
      .subscribe({
        next: () => {
          resetFormState(this.formState.form);
        },
        error: (error: HttpErrorResponse) => {
          this.formState.problemDetails.set(error.error);
        },
      });
  }

  private buildBreadcrumbItems(): BreadcrumbItem[] {
    return [
      {
        label: 'userProfiles.profile.title',
        icon: 'person',
        link: '/user-profiles',
      },
      {
        label: 'userProfiles.update.title',
        icon: 'edit',
      },
    ];
  }

  private buildForm(): void {
    this.formState.form = this.fb.nonNullable.group({
      nickname: [this.profile()?.nickname, [Validators.required, Validators.maxLength(20)]],
      slug: [this.profile()?.slug, [Validators.required, slugValidator()]],
      firstName: [this.profile()?.firstName, [Validators.maxLength(50)]],
      lastName: [this.profile()?.lastName, [Validators.maxLength(50)]],
      country: [
        this.profile()?.country,
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(2),
          Validators.pattern(/^[A-Z]{2}$/),
        ],
      ],
      bio: [this.profile()?.bio, [Validators.maxLength(500)]],
      avatarUrl: [this.profile()?.avatarUrl, []],
    });

    this.initializeSlugSync();
  }

  private initializeSlugSync(): void {
    if (this.currentProfileStateService.state.hasProfile()) {
      return;
    }

    const nicknameControl = this.formState.form.controls['nickname'];
    const slugControl = this.formState.form.controls['slug'];

    nicknameControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((nickname) => {
      const slug = slugify(nickname ?? '');

      slugControl.setValue(slug, {
        emitEvent: false,
      });
    });
  }
}
