import { Injectable } from '@angular/core';
import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache, ApolloClient } from '@apollo/client/core';
import { setContext } from '@apollo/client/link/context';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GraphQLClient {
  private apolloClient: ApolloClient<any>;

  constructor(private httpLink: HttpLink) {
    const http = this.httpLink.create({ uri: environment.graphqlUri });

    const auth = setContext(() => {
      const token = localStorage.getItem('token');
      return {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        }
      };
    });

    this.apolloClient = new ApolloClient({
      link: auth.concat(http),
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: {
          fetchPolicy: 'network-only',
        },
      },
    });
  }

  getClient() {
    return this.apolloClient;
  }
}
