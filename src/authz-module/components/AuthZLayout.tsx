import { ReactNode } from 'react';
import { AssignRoleWizardProvider } from '@src/authz-module/role-assignation-wizard';
import AuthZTitle, { AuthZTitleProps } from './AuthZTitle';

interface AuthZLayoutProps extends AuthZTitleProps {
  children: ReactNode;
}

/**
 * Page chrome for the authz module: the title band, then the body below it.
 * The body only paints its colour, edge to edge. Each page marks the parts of its
 * content that should line up with the header using `page-band`, so anything meant
 * to bleed across the full width -- a stepper header, a toolbar -- simply omits it.
 * It also hosts the page's single assign role wizard, opened from the header or the body.
 */
const AuthZLayout = ({ children, ...titleProps }: AuthZLayoutProps) => (
  <AssignRoleWizardProvider>
    <div className="authz-module">
      <AuthZTitle {...titleProps} />
      {children}
    </div>
  </AssignRoleWizardProvider>
);

export default AuthZLayout;
