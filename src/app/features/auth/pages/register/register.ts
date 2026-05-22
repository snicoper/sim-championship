import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { AppEnvironment } from '../../../../core/config/app-environment';
import { SiteUrls } from '../../../../core/navigation/site-urls';
import { BtnLoading } from '../../../../shared/components/buttons/btn-loading/btn-loading';
import { NonFieldErrors } from '../../../../shared/forms/errors/non-field-errors/non-field-errors';
import { FormIconPosition } from '../../../../shared/forms/form-icon-position.enum';
import { FormState } from '../../../../shared/forms/form-state.model';
import { createFormState, resetFormState } from '../../../../shared/forms/form-utils';
import { FormInput } from '../../../../shared/forms/inputs/form-input/form-input';
import { FormInputType } from '../../../../shared/forms/inputs/form-input/form-input.type';
import { emailValidator } from '../../../../shared/forms/validators/email.validator';
import { passwordMustMatchValidator } from '../../../../shared/forms/validators/password-must-match.validator';
import { AuthApiService } from '../../services/auth-api.service';
import { RegisterRequest } from './register.request';

@Component({
  selector: 'vrm-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    TranslatePipe,
    NonFieldErrors,
    FormInput,
    BtnLoading,
  ],
  templateUrl: './register.html',
  styleUrl: './register.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authApiService = inject(AuthApiService);

  protected readonly formState: FormState = createFormState(this.fb.nonNullable.group({}));
  protected readonly formInputTypes = FormInputType;
  protected readonly iconPositions = FormIconPosition;
  protected readonly siteName = AppEnvironment.SiteName;
  protected readonly siteUrls = SiteUrls;

  ngOnInit(): void {
    this.buildForm();
  }

  protected handleSubmit(): void {
    this.formState.problemDetails.set(null);
    this.formState.isSubmitted.set(true);

    if (this.formState.form.invalid) {
      this.formState.form.markAllAsTouched();

      return;
    }

    const registerRequest: RegisterRequest = this.formState.form.getRawValue();
    this.register(registerRequest);
  }

  private buildForm(): void {
    this.formState.form = this.fb.nonNullable.group(
      {
        email: ['', [Validators.required, emailValidator()]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      {
        validators: [passwordMustMatchValidator('password', 'confirmPassword')],
      },
    );
  }

  private register(registerRequest: RegisterRequest): void {
    this.formState.isLoading.set(true);

    this.authApiService
      .register(registerRequest)
      .pipe(finalize(() => this.formState.isLoading.set(false)))
      .subscribe({
        next: () => {
          resetFormState(this.formState.form);
        },
        error: (error: HttpErrorResponse) => {
          this.formState.problemDetails.set(error.error);
        },
      });
  }
}
