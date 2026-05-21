import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import RegexUtils from '../../../core/utils/regex.utils';

/** Validación de correo electrónico. */
export const emailValidator = (): ValidatorFn => {
  return (control: AbstractControl): ValidationErrors | null => {
    const isValid = RegexUtils.email.test(control.value);

    return isValid ? null : { email: true };
  };
};
