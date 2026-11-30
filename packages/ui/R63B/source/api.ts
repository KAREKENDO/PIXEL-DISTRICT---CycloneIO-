import ApolloClient from 'apollo-boost'

const API: ApolloClient<Object> = new ApolloClient({
	uri: '/graphql'
})

export {
	API
}