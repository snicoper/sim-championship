import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, filter, finalize, map, switchMap, tap } from 'rxjs';
import { SiteUrls } from '../../../../core/navigation/site-urls';
import { SnackBarService } from '../../../../core/services/snackbar.service';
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly snackBarService = inject(SnackBarService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly profile = this.currentProfileStateService.state.profile;
  protected readonly formState: FormState = createFormState(this.fb.nonNullable.group({}));
  protected readonly formInputTypes = FormInputType;
  protected readonly iconPositions = FormIconPosition;
  protected readonly siteUrls = SiteUrls;
  protected readonly breadcrumbItems = this.buildBreadcrumbItems();

  protected isCheckingSlug = false;

  ngOnInit(): void {
    this.buildForm();
  }

  protected handleSubmit(): void {
    this.formState.isSubmitted.set(true);

    if (this.formState.form.invalid) {
      this.formState.form.markAllAsTouched();

      return;
    }

    const updateRequest: UpdateRequest = this.formState.form.getRawValue();
    this.update(updateRequest);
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
      slug: [
        this.profile()?.slug,
        {
          validators: [Validators.required, slugValidator()],
          updateOn: 'change',
        },
      ],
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
    });

    this.initializeSlugSync();
    this.initializeSlugAvailabilityCheck();
  }

  private initializeSlugSync(): void {
    if (this.currentProfileStateService.state.hasProfile()) {
      return;
    }

    const nicknameControl = this.formState.form.controls['nickname'];
    const slugControl = this.formState.form.controls['slug'];

    nicknameControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((nickname) => {
      const slug = slugify(nickname ?? '');

      slugControl.setValue(slug, { emitEvent: true });
      slugControl.markAsTouched();
      slugControl.updateValueAndValidity({ emitEvent: true });

      this.cdr.markForCheck();
    });
  }

  private initializeSlugAvailabilityCheck(): void {
    const slugControl = this.formState.form.controls['slug'];

    slugControl.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        tap(() => {
          this.removeSlugUnavailableError(slugControl);
        }),
        filter((slug): slug is string => !!slug && slugControl.valid),
        tap(() => {
          this.isCheckingSlug = true;
          this.cdr.markForCheck();
        }),
        switchMap((slug) =>
          this.userProfilesApiService
            .slugAvailability(slug)
            .pipe(map((response) => ({ slug, response }))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ slug, response }) => {
        if (slug !== slugControl.value) {
          return;
        }

        this.isCheckingSlug = false;

        if (!response.isAvailable) {
          slugControl.setErrors({
            ...slugControl.errors,
            slugUnavailable: true,
          });
        }

        this.cdr.markForCheck();
      });
  }

  private removeSlugUnavailableError(slugControl: typeof this.formState.form.controls.slug): void {
    if (!slugControl.hasError('slugUnavailable')) {
      return;
    }

    const { slugUnavailable: _, ...errors } = slugControl.errors ?? {};
    slugControl.setErrors(Object.keys(errors).length ? errors : null);
  }

  private update(updateRequest: UpdateRequest): void {
    this.formState.isLoading.set(true);

    this.userProfilesApiService
      .update(updateRequest)
      .pipe(
        switchMap(() => this.currentProfileStateService.load()),
        finalize(() => this.formState.isLoading.set(false)),
      )
      .subscribe({
        next: () => {
          resetFormState(this.formState.form);
          this.snackBarService.success('Your profile has been updated.');
          this.router.navigate([SiteUrls.userProfiles.profile]);
        },
        error: (error: HttpErrorResponse) => {
          this.formState.problemDetails.set(error.error);
        },
      });
  }
}
