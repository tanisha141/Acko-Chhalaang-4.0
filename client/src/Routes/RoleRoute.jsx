import React from "react";
import { Route, Redirect } from "react-router-dom";

export const RoleRoute = ({ requiredRole, children, ...rest }) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ackoToken') : null;
  const role = typeof window !== 'undefined' ? localStorage.getItem('ackoRole') : null;
  return (
    <Route
      {...rest}
      render={({ location }) =>
        token && (!requiredRole || role === requiredRole) ? (
          children
        ) : (
          <Redirect
            to={{ pathname: "/login", state: { from: location } }}
          />
        )
      }
    />
  );
};
